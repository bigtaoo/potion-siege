// The endless and weekly boards behind proofs, end to end on the collector (POST /p): a save
// edited by hand to endless.best 500 never reaches the board, and a real tower run's replay,
// played again in a worker with the sim bundle built as the deploy builds it, puts its wave on.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { rateOf } from '../collectorLimits.mjs';
import { tagOf } from '../leaderboard.mjs';
import { load, NOON, request, resetState, state, type Handler } from './collectorHarness';
import { towerRun, towerSave } from './proofRun';
import { buildSim } from './simBundle';

vi.mock('node:http', async () => (await import('./collectorHarness')).fakeHttp);
vi.mock('node:fs', async () => (await import('./collectorHarness')).fakeFs);

const ID = 'a'.repeat(24);
const TOKEN = 'b'.repeat(32);

// the sim bundle goes to a real directory (node:fs is the harness's here)
const fs = await vi.importActual<typeof import('node:fs')>('node:fs');
const os = await vi.importActual<typeof import('node:os')>('node:os');
const path = await vi.importActual<typeof import('node:path')>('node:path');
let dir = '';
const run = towerRun();

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proofs-e2e-'));
  vi.stubEnv('COLLECTOR_RUN_CHECK', buildSim(dir));
});
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOON);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  resetState();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const copy = (handler: Handler, save: string) => request(handler, 'POST', '/s', JSON.stringify({ id: ID, token: TOKEN, at: 1, save })).res.status;
const post = (handler: Handler) => request(handler, 'POST', '/l', JSON.stringify({ id: ID, token: TOKEN, platform: 'web' })).res.status;
const prove = (handler: Handler, over: Record<string, unknown> = {}) =>
  request(handler, 'POST', '/p', JSON.stringify({ id: ID, token: TOKEN, platform: 'web', week: run.week, save: run.save, replay: run.replay, ...over })).res
    .status;
const board = (handler: Handler, name: 'endless' | 'weekly') =>
  JSON.parse(request(handler, 'GET', `/l?board=${name}&me=${ID}`).res.body ?? 'null') as { total: number; rows: { tag: string; score: number }[] };

/** A save as the real one, edited by hand: endless.best and this week's best 500. */
function forged(): string {
  const m = JSON.parse(run.save) as ReturnType<typeof towerSave>;
  m.endless.best = 500;
  m.alchemy.week.best = 500;
  return JSON.stringify(m);
}

describe('the boards behind proofs on the collector', () => {
  it('keeps a save edited to endless.best 500 off the board', async () => {
    const handler = await load();
    expect(copy(handler, forged())).toBe(204);
    expect(post(handler)).toBe(204);
    expect(board(handler, 'endless').total).toBe(0);
    expect(board(handler, 'weekly').total).toBe(0);
    // a replay the game did not play proves nothing either: logged, and still off the board
    expect(prove(handler, { save: forged(), replay: { ...run.replay, hash: run.replay.hash + 1 } })).toBe(202);
    await vi.waitFor(() => expect(String(state.files.get('/data/proofs/rejected.ndjson') ?? '')).toContain('"why":"hash"'), { timeout: 20_000 });
    expect(board(handler, 'endless').total).toBe(0);
    // a real run proves its own wave, not the 500 the save says
    expect(prove(handler, { save: forged() })).toBe(202);
    await vi.waitFor(() => expect(board(handler, 'endless').total).toBe(1), { timeout: 20_000 });
    expect(board(handler, 'endless').rows).toEqual([{ rank: 1, tag: tagOf(ID), score: run.wave, me: true }]);
  });

  it("puts a real run's wave on the endless and weekly boards once its replay plays back", async () => {
    const handler = await load();
    expect(run.wave).toBeGreaterThan(0);
    expect(copy(handler, run.save)).toBe(204);
    expect(post(handler)).toBe(204);
    expect(board(handler, 'endless').total).toBe(0);
    expect(prove(handler)).toBe(202);
    await vi.waitFor(() => expect(board(handler, 'endless').total).toBe(1), { timeout: 20_000 });
    expect(board(handler, 'endless').rows[0].score).toBe(run.wave);
    expect(board(handler, 'weekly').rows).toEqual([{ rank: 1, tag: tagOf(ID), score: run.wave, me: true }]);
    const book = JSON.parse(String(state.files.get('/data/boards/proofs.json')));
    expect(book[ID]).toMatchObject({ endless: run.wave, weekly: { day: run.week, score: run.wave } });
    expect(state.files.has(`/data/proofs/rejected.ndjson`)).toBe(false);
  });

  it('answers 400 to a proof that is none, 404 without the copy', async () => {
    const handler = await load();
    expect(prove(handler)).toBe(404);
    copy(handler, run.save);
    expect(prove(handler, { week: '2026-10-13' })).toBe(400);
    expect(request(handler, 'POST', '/p', '{').res.status).toBe(400);
    expect(rateOf('POST', '/p')).toBe('proofs');
  });

  it('stands the entries on the boards when proofs began as proven', async () => {
    const entry = { id: ID, score: 77, reached: NOON, at: NOON };
    state.files.set('/data/boards/endless.json', JSON.stringify({ entries: [entry] }));
    const handler = await load();
    expect(JSON.parse(String(state.files.get('/data/boards/proofs.json')))[ID]).toMatchObject({ endless: 77 });
    // the copy's next post keeps its place, and an unproven claim past it goes no higher
    const m = JSON.parse(run.save) as ReturnType<typeof towerSave>;
    m.endless.best = 90;
    copy(handler, JSON.stringify(m));
    post(handler);
    expect(board(handler, 'endless').rows[0].score).toBe(77);
  });
});
