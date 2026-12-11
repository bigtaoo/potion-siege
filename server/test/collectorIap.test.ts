// Purchases on the collector (POST /iap): a save copy's order goes into <dir>/iap, the same order
// from another copy is refused, and that copy's scores stay off the leaderboards.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rateOf, RATES } from '../collectorLimits.mjs';
import { newMeta } from '../../src/sim/meta';
import { load, NOON, request, resetState, state, type Handler } from './collectorHarness';

vi.mock('node:http', async () => (await import('./collectorHarness')).fakeHttp);
vi.mock('node:fs', async () => (await import('./collectorHarness')).fakeFs);

const A = { id: 'a'.repeat(24), token: 'b'.repeat(32) };
const B = { id: 'c'.repeat(24), token: 'd'.repeat(32) };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOON);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubEnv('YANDEX_IAP_KEY', '');
  resetState();
  const proven = { at: NOON, endless: 500 };
  state.files.set('/data/boards/proofs.json', JSON.stringify({ [A.id]: proven, [B.id]: proven }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function save(): string {
  const m = newMeta();
  m.runs = 40;
  m.cleared = 12;
  m.endless.best = 20;
  m.endless.runs = 2;
  return JSON.stringify(m);
}
const copy = (handler: Handler, who: typeof A) => request(handler, 'POST', '/s', JSON.stringify({ ...who, at: 1, save: save() })).res.status;
async function buy(handler: Handler, who: typeof A, order: string) {
  const { res } = request(handler, 'POST', '/iap', JSON.stringify({ ...who, platform: 'yandex', product: 'gems_s', order, data: 'sig.body' }));
  await vi.waitFor(() => expect(res.status).toBeGreaterThan(0));
  return res;
}

describe('purchases on the collector', () => {
  it('routes POST /iap to its own budget', () => {
    expect(rateOf('POST', '/iap')).toBe('iap');
    expect(RATES.iap.requests).toBe(10);
  });

  it("keeps a copy's order, refuses it to another copy and keeps that copy off the boards", async () => {
    const handler = await load();
    expect((await buy(handler, A, 'tok-1')).status).toBe(404); // no copy yet: the game sends later
    copy(handler, A);
    copy(handler, B);
    const res = await buy(handler, A, 'tok-1');
    expect(res.status).toBe(200);
    expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
    expect(JSON.parse(String(state.files.get(`/data/iap/${A.id}.json`))).orders).toEqual([
      { o: 'tok-1', p: 'gems_s', h: 'yandex', at: expect.any(Number), c: 'unchecked' },
    ]);
    expect((await buy(handler, A, 'tok-1')).status).toBe(200);
    expect((await buy(handler, B, 'tok-1')).status).toBe(422);
    expect(request(handler, 'POST', '/l', JSON.stringify(A)).res.status).toBe(204);
    expect(request(handler, 'POST', '/l', JSON.stringify(B)).res.status).toBe(422);
    expect((await buy(handler, A, 'not an order')).status).toBe(400);
  });
});
