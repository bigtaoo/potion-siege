// A player's save copy from the game to the collector and back (saveVault.ts → POST /s →
// server/saveVault.mjs → POST /s/get): only the device that made a copy replaces it, an account's
// copy is the one of the device the account is bound to (the first to write for it, or one that
// proves the account with a CrazyGames token), and copies go KEEP_MONTHS after their last change.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accountHash } from '../cgToken.mjs';
import { cleanSave, KEEP_MONTHS } from '../saveVault.mjs';
import { fetchCopy, VaultUpload } from '../../src/save/saveVault';
import { saveWith } from '../../src/save/testSaves';
import { hourlyTimers, hourPasses, load, NOON, request, resetState, state, type FakeRes, type Handler } from './collectorHarness';
import { jwtSigner } from './testJwt.mjs';

vi.mock('node:http', async () => (await import('./collectorHarness')).fakeHttp);
vi.mock('node:fs', async () => (await import('./collectorHarness')).fakeFs);

const SAVES = '/data/saves';
const ID = 'a'.repeat(24);
const TOKEN = 'b'.repeat(32);
const A = { id: ID, token: TOKEN };
const B = { id: 'e'.repeat(24), token: 'f'.repeat(32) };
const HASH = 'c'.repeat(16);
const ACCT = `pg-${HASH}`;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOON);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  resetState();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const body = (over: Record<string, unknown> = {}) => JSON.stringify({ ...A, acct: ACCT, at: 1, save: saveWith(3), ...over });
const post = (handler: Handler, text: string) => request(handler, 'POST', '/s', text).res;
const read = (handler: Handler, ask: unknown) => request(handler, 'POST', '/s/get', JSON.stringify(ask)).res;
/** The copy device `key` gets for the account (A's by default), or null for none. */
const saveOf = (handler: Handler, key: object = A, acct = ACCT): string | null =>
  (JSON.parse(read(handler, { acct, ...key }).body ?? 'null') as { save: string } | null)?.save ?? null;
const indexOf = (acct: string): unknown => JSON.parse(String(state.files.get(`${SAVES}/acct-${acct}.json`) ?? 'null'));
/** Waits for a request that checks a CrazyGames token. */
const answered = async (res: FakeRes) => vi.waitFor(() => expect(res.ended).toBe(true));

describe('save copies on the collector', () => {
  it("keeps the game's copy and hands it back to the device the account is bound to", async () => {
    const handler = await load();
    const statuses: number[] = [];
    const up = new VaultUpload('/s', (_url, text) => statuses.push(post(handler, text).status));
    up.queue({ owner: `pg:${HASH}`, at: 5, save: saveWith(4, 2), ...A });
    up.flush();
    expect(statuses).toEqual([204]);
    const kept = JSON.parse(String(state.files.get(`${SAVES}/${ID}.json`)));
    expect(kept).toMatchObject({ id: ID, acct: ACCT, at: NOON, runs: 4 });
    expect(JSON.stringify(kept)).not.toContain(TOKEN);
    const get = async (url: string, text: string) => (expect(url).toBe('/s/get'), JSON.parse(read(handler, JSON.parse(text)).body ?? 'null'));
    expect(await fetchCopy('/s', `pg:${HASH}`, { key: A }, get)).toEqual({ owner: `pg:${HASH}`, at: NOON, save: saveWith(4, 2) });
    // without the device's secret there is nothing
    expect(await fetchCopy('/s', `pg:${HASH}`, {}, get)).toBeNull();
    expect(await fetchCopy('/s', `pg:${HASH}`, { key: { id: ID, token: B.token } }, get)).toBeNull();
  });

  it("refuses a copy under another device's id", async () => {
    const handler = await load();
    expect(post(handler, body()).status).toBe(204);
    expect(post(handler, body({ token: 'd'.repeat(32), save: saveWith(99) })).status).toBe(403);
    expect(post(handler, body({ save: saveWith(5) })).status).toBe(204);
    expect(saveOf(handler)).toBe(saveWith(5));
  });

  it('binds an account to the device that first wrote for it; another device reads only its own copy', async () => {
    const handler = await load();
    post(handler, body({ save: saveWith(3) }));
    expect(post(handler, body({ ...B, save: saveWith(90) })).status).toBe(204);
    expect([saveOf(handler), saveOf(handler, B)]).toEqual([saveWith(3), saveWith(90)]);
    expect(read(handler, { acct: ACCT }).status).toBe(204);
    expect(read(handler, { acct: ACCT, id: ID, token: B.token }).status).toBe(204);
    // the bound device's copy stays the account's, even going back (a restored older save)
    post(handler, body({ save: saveWith(2) }));
    expect([saveOf(handler), saveOf(handler, B)]).toEqual([saveWith(2), saveWith(90)]);
    expect(indexOf(ACCT)).toMatchObject({ id: ID, runs: 2 });
    // another host's account with the same hash is another account
    expect(saveOf(handler, B, `cg-${HASH}`)).toBe(saveWith(90));
    expect(indexOf(`cg-${HASH}`)).toBeNull();
  });

  it('keeps the account names of before bound to the device whose copy they name', async () => {
    const handler = await load();
    // the games of before sent the bare hash, and the copy with the most battles was named
    post(handler, body({ acct: HASH, save: saveWith(5) }));
    post(handler, body({ ...B, acct: HASH, save: saveWith(4) }));
    state.files.set(`${SAVES}/acct-${HASH}.json`, JSON.stringify({ id: ID, runs: 5, at: NOON }));
    expect([saveOf(handler), saveOf(handler, B)]).toEqual([saveWith(5), saveWith(4)]);
    // they asked with GET /s?acct= and now hear there is nothing
    expect(request(handler, 'GET', `/s?acct=${HASH}`).res.status).toBe(204);
    // another device cannot move it, under the old name or the new
    post(handler, body({ ...B, acct: HASH, save: saveWith(50) }));
    post(handler, body({ ...B, save: saveWith(51) }));
    expect([saveOf(handler), saveOf(handler, B, HASH)]).toEqual([saveWith(5), saveWith(51)]);
    expect(indexOf(ACCT)).toBeNull();
    // the bound device's next copy names it under the new name
    post(handler, body({ save: saveWith(6) }));
    expect(indexOf(ACCT)).toMatchObject({ id: ID, runs: 6 });
    expect([saveOf(handler), saveOf(handler, {}, HASH)]).toEqual([saveWith(6), null]);
  });

  it('lets a device that proves a CrazyGames account read it and take it over', async () => {
    const signer = jwtSigner();
    vi.stubEnv('COLLECTOR_CG_GAME_ID', '4242');
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => signer.jwks }));
    const handler = await load();
    const acct = `cg-${accountHash('u-1')}`;
    const jwt = (userId: string) => signer.sign({ userId, gameId: 4242, exp: NOON / 1000 + 3600 });
    post(handler, body({ acct, save: saveWith(3) }));
    // a new device with a token of the account reads it; one with another account's does not
    let res = read(handler, { acct, cg: jwt('u-1') });
    await answered(res);
    expect(JSON.parse(res.body ?? 'null')).toEqual({ at: NOON, save: saveWith(3) });
    res = read(handler, { acct, cg: jwt('u-2') });
    await answered(res);
    expect(res.status).toBe(204);
    // a copy with another account's token is kept as that device's own and moves nothing
    res = post(handler, body({ ...B, acct, cg: jwt('u-2'), save: saveWith(40) }));
    await answered(res);
    expect([res.status, saveOf(handler, A, acct), saveOf(handler, B, acct)]).toEqual([204, saveWith(3), saveWith(40)]);
    // with the account's own, the account follows that device
    res = post(handler, body({ ...B, acct, cg: jwt('u-1'), save: saveWith(41) }));
    await answered(res);
    expect(res.status).toBe(204);
    expect([saveOf(handler, B, acct), saveOf(handler, A, acct)]).toEqual([saveWith(41), saveWith(3)]);
    expect(indexOf(acct)).toMatchObject({ id: B.id, runs: 41 });
  });

  it('answers 204 for an account it has nothing of and 400 for a bad ask', async () => {
    const handler = await load();
    post(handler, body({ acct: undefined }));
    // a device always gets its own copy back
    expect(read(handler, { acct: ACCT, ...A }).body).toBe(JSON.stringify({ at: NOON, save: saveWith(3) }));
    expect(read(handler, { acct: `pg-${'d'.repeat(16)}` }).status).toBe(204);
    for (const bad of [{ acct: 'NOPE' }, { acct: `pg_${HASH}` }, {}, []]) expect(read(handler, bad).status, JSON.stringify(bad)).toBe(400);
    expect(request(handler, 'POST', '/s/get', '{oops').res.status).toBe(400);
    expect(request(handler, 'GET', '/s?x=1').res.status).toBe(204);
  });

  it('takes well-formed copies only', async () => {
    const handler = await load();
    const keys = [body({ id: 'short' }), body({ token: 'Z'.repeat(32) }), body({ acct: 'x' }), body({ acct: `PG-${HASH}` })];
    for (const bad of ['{oops', '[]', ...keys, body({ save: '{oops' }), body({ save: '[1]' }), body({ save: 5 })]) {
      expect(post(handler, bad).status, bad).toBe(400);
    }
    expect(cleanSave(JSON.parse(body({ extra: 1, acct: undefined, cg: 'jwt' })))).toEqual({ ...A, save: saveWith(3) });
    expect(cleanSave(JSON.parse(body({ cg: 'jwt' })))).toEqual({ ...A, acct: ACCT, cg: 'jwt', save: saveWith(3) });
    expect(cleanSave(JSON.parse(body({ cg: 'x'.repeat(5000) })))?.cg).toBeUndefined();
    expect(cleanSave(JSON.parse(body({ save: 'x'.repeat(70_000) })))).toBeNull();
  });

  it('answers 503 when the disk refuses the copy', async () => {
    const handler = await load();
    state.readOnly = true;
    expect(post(handler, body()).status).toBe(503);
  });

  it(`drops copies ${KEEP_MONTHS} months after their last change`, async () => {
    hourlyTimers();
    const handler = await load();
    hourPasses(NOON);
    post(handler, body());
    const old = NOON - 430 * 86_400_000;
    for (const f of [`${SAVES}/${ID}.json`, `${SAVES}/acct-${ACCT}.json`]) state.mtimes.set(f, old);
    post(handler, body({ id: 'f'.repeat(24), acct: undefined }));
    // pruned on the next hour's chores
    hourPasses(NOON + 3600_000);
    post(handler, body({ id: 'f'.repeat(24), acct: undefined }));
    expect([...state.files.keys()].filter((f) => f.startsWith(SAVES))).toEqual([`${SAVES}/${'f'.repeat(24)}.json`]);
    expect(read(handler, { acct: ACCT, ...A }).status).toBe(204);
  });
});
