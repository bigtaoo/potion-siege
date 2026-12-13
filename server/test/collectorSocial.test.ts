// Friends and duels end to end on the collector (POST /f, POST /d): two copies become friends on
// a code, one sends a real tower run, the other answers on the same seed with its own save, both
// runs are played again in a worker with the sim bundle the deploy builds, and the win counts.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { rateOf, RATES } from '../collectorLimits.mjs';
import { tagOf } from '../leaderboard.mjs';
import { load, NOON, request, resetState, state, type Handler } from './collectorHarness';
import { towerRun, towerSave } from './proofRun';
import { buildSim } from './simBundle';

vi.mock('node:http', async () => (await import('./collectorHarness')).fakeHttp);
vi.mock('node:fs', async () => (await import('./collectorHarness')).fakeFs);

const A = { id: 'a'.repeat(24), token: 'b'.repeat(32) };
const B = { id: 'c'.repeat(24), token: 'd'.repeat(32) };

const fs = await vi.importActual<typeof import('node:fs')>('node:fs');
const os = await vi.importActual<typeof import('node:os')>('node:os');
const path = await vi.importActual<typeof import('node:path')>('node:path');
let dir = '';
const mine = towerRun();
// the friend's own (stronger) save, on the duel's seed
const theirs = towerRun({ ticks: 3000, seed: mine.replay.seed, meta: towerSave(14, (m) => (m.workshop.wall = 3)) });

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'social-e2e-'));
  vi.stubEnv('COLLECTOR_RUN_CHECK', buildSim(dir));
}, 60_000); // the sim bundle takes seconds, more under a full parallel run
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

beforeEach(() => {
  // the proof check's CHECK_MS clock is faked too: the verdict is the worker's, never a race with a
  // loaded machine's clock (proofCheck.test.ts covers the time limit)
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(NOON);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  resetState();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

type Who = typeof A;
const json = (handler: Handler, url: string, who: Who, body: Record<string, unknown>) => {
  const { res } = request(handler, 'POST', url, JSON.stringify({ ...who, ...body }));
  return { status: res.status, doc: res.body ? JSON.parse(res.body) : undefined };
};
const copy = (handler: Handler, who: Who, save: string) => request(handler, 'POST', '/s', JSON.stringify({ ...who, at: 1, save })).res.status;
/** Waits until the loaded collector's proof queue has played every run in it (ProofDesk idle). */
const checked = async () => {
  const { desk } = await import('../collector.mjs');
  await desk.idle;
  expect(desk.down).toBeNull();
  expect(desk.queue).toEqual([]);
};

describe('friends and duels on the collector', () => {
  it('makes friends on a code and plays a duel through to a win', async () => {
    const handler = await load();
    copy(handler, A, mine.save);
    copy(handler, B, theirs.save);
    const code = json(handler, '/f', B, { op: 'me' }).doc.me.code as string;
    const added = json(handler, '/f', A, { op: 'add', code });
    expect(added.doc.friends).toEqual([expect.objectContaining({ tag: tagOf(B.id), endless: theirs.wave })]);

    const run = { week: mine.week, save: mine.save, replay: mine.replay, wave: mine.wave, ticks: mine.replay.ticks };
    const sent = json(handler, '/d', A, { op: 'send', platform: 'web', to: [tagOf(B.id)], ...run });
    expect(sent.status).toBe(202);
    const cid = sent.doc.cid as string;
    await checked();
    expect(json(handler, '/d', B, { op: 'inbox' }).doc.duels).toHaveLength(1);
    const duel = json(handler, '/d', B, { op: 'inbox' }).doc.duels[0];
    expect(duel).toMatchObject({ cid, mine: false, seed: mine.replay.seed, week: mine.week, a: { state: 'ok', wave: mine.wave } });

    const answer = { cid, save: theirs.save, replay: theirs.replay, wave: theirs.wave, ticks: theirs.replay.ticks };
    expect(json(handler, '/d', B, { op: 'answer', ...answer }).status).toBe(202);
    await checked();
    expect(json(handler, '/d', A, { op: 'inbox' }).doc.duels[0].to[0].state).toBe('ok');
    const won = Math.sign(theirs.wave - mine.wave) || Math.sign(theirs.replay.ticks - mine.replay.ticks);
    expect(won).not.toBe(0);
    expect(json(handler, '/f', B, { op: 'list' }).doc.me.wins).toBe(won > 0 ? 1 : 0);
    expect(json(handler, '/f', A, { op: 'list' }).doc.me.wins).toBe(won < 0 ? 1 : 0);
    // the queue is empty: nothing of either run is left on the server but the duel's numbers
    expect([...state.files.keys()].filter((f) => f.startsWith('/data/proofs/') && f.endsWith('.json'))).toEqual([]);
  }, 120_000);

  it('turns away a forged answer: claimed wave 500 on another seed', async () => {
    const handler = await load();
    copy(handler, A, mine.save);
    copy(handler, B, theirs.save);
    json(handler, '/f', A, { op: 'add', code: json(handler, '/f', B, { op: 'me' }).doc.me.code });
    const cid = json(handler, '/d', A, { op: 'send', platform: 'web', to: [tagOf(B.id)], week: mine.week, save: mine.save, replay: mine.replay,
      wave: mine.wave, ticks: mine.replay.ticks }).doc.cid;
    await checked();
    expect(json(handler, '/d', B, { op: 'inbox' }).doc.duels).toHaveLength(1);
    const other = towerRun({ seed: mine.replay.seed + 1 });
    expect(json(handler, '/d', B, { op: 'answer', cid, save: other.save, replay: other.replay, wave: 500, ticks: 1 }).status).toBe(400);
    // the right seed with a hash edited by hand: queued, then bad
    const forged = { ...theirs.replay, hash: theirs.replay.hash ^ 1 };
    expect(json(handler, '/d', B, { op: 'answer', cid, save: theirs.save, replay: forged, wave: 500, ticks: 1 }).status).toBe(202);
    await checked();
    expect(json(handler, '/d', A, { op: 'inbox' }).doc.duels[0].to[0].state).toBe('bad');
    expect(json(handler, '/f', B, { op: 'list' }).doc.me.wins).toBe(0);
  }, 120_000);

  it('charges /f and /d to budgets of their own', async () => {
    const handler = await load();
    expect(rateOf('POST', '/f')).toBe('friends');
    expect(rateOf('POST', '/d')).toBe('duels');
    expect(RATES.friends.requests).toBeGreaterThan(0);
    expect(json(handler, '/f', A, { op: 'me' }).status).toBe(404);
    expect(request(handler, 'POST', '/f', 'x'.repeat(2000)).res.status).toBe(413);
    expect(request(handler, 'POST', '/d', '{').res.status).toBe(400);
  });
});
