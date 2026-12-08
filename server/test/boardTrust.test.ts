// How far the boards trust a save (server/boardTrust.mjs): the endless and weekly top rows need a
// proof, and a stars jump the save's runs cannot explain is held.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { capClaim, MIN_RUN_MS, openTo, PROVE_ROWS, starsHeld } from '../boardTrust.mjs';
import { Leaderboards, MAX_HELD, RISE, type BoardEntry } from '../leaderboard.mjs';
import { newMeta } from '../../src/sim/meta';
import { fakeFs, resetState } from './collectorHarness';

vi.mock('node:http', async () => (await import('./collectorHarness')).fakeHttp);
vi.mock('node:fs', async () => (await import('./collectorHarness')).fakeFs);

const ID = 'a'.repeat(24);
const NOW = Date.UTC(2026, 9, 18, 12);
const WEEK = '2026-10-12';
const other = (i: number) => i.toString(16).padStart(24, '0');

/** `n` other entries scored from `top` down by one. */
function others(n: number, top: number, extra: Partial<BoardEntry> = {}): BoardEntry[] {
  return Array.from({ length: n }, (_, i) => ({ id: other(i), score: top - i, reached: NOW, at: NOW, ...extra }));
}

/** A save past chapter one with endless wave `best`, a tower best `week` this week, `stars` stars over `runs` battles. */
function save({ best = 0, week = 0, stars = 0, runs = 400 } = {}): string {
  const m = newMeta();
  m.runs = runs;
  m.cleared = 40;
  m.endless.best = best;
  m.endless.runs = 5;
  m.alchemy.week.id = WEEK;
  m.alchemy.week.best = week;
  m.stars.normal = Array.from({ length: 40 }, (_, i) => Math.max(0, Math.min(3, stars - 3 * i)));
  return JSON.stringify(m);
}

beforeEach(() => resetState());

describe('the open rows below the top', () => {
  it(`is 0 while fewer than ${PROVE_ROWS} others are ranked, else one under the ${PROVE_ROWS}th`, () => {
    expect(openTo(others(PROVE_ROWS - 1, 200), ID)).toBe(0);
    expect(openTo(others(PROVE_ROWS + 10, 200), ID)).toBe(200 - PROVE_ROWS);
    // the copy's own entry is not one of the others
    expect(openTo([{ id: ID, score: 999 }, ...others(PROVE_ROWS, 200)], ID)).toBe(200 - PROVE_ROWS);
    expect(openTo(others(PROVE_ROWS, 0), ID)).toBe(0);
  });

  it("counts only the day's entries on a dated board, and the platform's when one is named", () => {
    const list = [...others(PROVE_ROWS, 300, { day: '2026-10-05' }), ...others(PROVE_ROWS, 200, { day: WEEK })];
    expect(openTo(list, ID, { day: WEEK })).toBe(200 - PROVE_ROWS);
    const mixed = [...others(PROVE_ROWS, 300, { platform: 'web' }), ...others(10, 100, { platform: 'ios' })];
    expect(openTo(mixed, ID, { platform: 'web' })).toBe(300 - PROVE_ROWS);
    expect(openTo(mixed, ID, { platform: 'ios' })).toBe(0);
  });
});

describe('a claim capped', () => {
  it('takes a proven claim as it is and caps an unproven one at the proof or the open rows', () => {
    expect(capClaim(80, 90, 0)).toEqual({ score: 80, proven: true });
    expect(capClaim(500, 90, 0)).toEqual({ score: 90, proven: true });
    expect(capClaim(500, 0, 40)).toEqual({ score: 40, proven: false });
    expect(capClaim(500, 30, 40)).toEqual({ score: 40, proven: false });
    expect(capClaim(20, 0, 40)).toEqual({ score: 20, proven: false });
    expect(capClaim(20, 0, 0)).toEqual({ score: 0, proven: false });
  });
});

describe('a stars jump held', () => {
  const was = { score: 30, at: NOW, runs: 20 };
  it('holds stars over the battles, battles over the time, runs that fell', () => {
    expect(starsHeld(was, 36, 22, NOW + 5 * MIN_RUN_MS)).toBeNull();
    expect(starsHeld(was, 37, 22, NOW + 5 * MIN_RUN_MS)).toBe('stars over runs');
    expect(starsHeld(was, 33, 19, NOW + 5 * MIN_RUN_MS)).toBe('runs fell');
    expect(starsHeld(was, 60, 40, NOW + MIN_RUN_MS)).toBe('runs too fast');
    expect(starsHeld(was, 60, 40, NOW + 19 * MIN_RUN_MS)).toBeNull();
  });

  it('takes a first post, a fall, or an entry from before runs were kept', () => {
    expect(starsHeld(null, 150, 50, NOW)).toBeNull();
    expect(starsHeld(was, 10, 0, NOW)).toBeNull();
    expect(starsHeld({ score: 30, at: NOW }, 150, 50, NOW)).toBeNull();
  });
});

describe('the boards with proofs behind them', () => {
  /** Boards whose proofs are `proofs` (board → score), with `n` others on endless and weekly. */
  function boards(proofs: Record<string, number> = {}, n = PROVE_ROWS + 10) {
    const lines: string[] = [];
    const b = new Leaderboards('/data/boards', (l) => lines.push(l), { proven: (_id, board) => proofs[board] ?? 0 });
    b.boards.endless.push(...others(n, 200));
    b.boards.weekly.push(...others(n, 200, { day: WEEK }));
    return { b, lines, rank: (board: 'endless' | 'weekly') => b.boards[board].findIndex((e) => e.id === ID) };
  }

  it('keeps a forged endless.best 500 out of the rows the boards show', () => {
    const { b, rank } = boards();
    b.post(ID, save({ best: 500, week: 500 }), NOW);
    for (const board of ['endless', 'weekly'] as const) {
      expect(rank(board)).toBeGreaterThanOrEqual(PROVE_ROWS);
      expect(b.top(board, PROVE_ROWS, ID, { now: NOW }).rows.some((r) => r.me)).toBe(false);
    }
    // below the open rows, and a new entry's bucket on top
    expect(b.boards.endless.find((e) => e.id === ID)?.score).toBe(Math.min(200 - PROVE_ROWS, RISE.endless.burst));
  });

  it('ranks a proven score at once, past the bucket', () => {
    const { b, rank } = boards({ endless: 480, weekly: 300 });
    b.post(ID, save({ best: 500, week: 450 }), NOW);
    expect(b.boards.endless[rank('endless')].score).toBe(480);
    expect(rank('endless')).toBe(0);
    expect(b.boards.weekly[rank('weekly')].score).toBe(300);
    expect(480).toBeGreaterThan(RISE.endless.burst);
  });

  it('caps an unproven score at 0 while the board is short, and keeps the other boards as they were', () => {
    const { b } = boards({}, 3);
    b.post(ID, save({ best: 30, week: 20, stars: 10 }), NOW);
    expect(b.boards.endless.some((e) => e.id === ID)).toBe(false);
    expect(b.boards.weekly.some((e) => e.id === ID)).toBe(false);
    expect(b.boards.stars.find((e) => e.id === ID)).toMatchObject({ score: 10, runs: 400 });
    // without a desk every claim stands as the bucket allows (restore, older tests)
    const plain = new Leaderboards('/data/plain', () => {});
    plain.post(ID, save({ best: 30 }), NOW);
    expect(plain.boards.endless[0].score).toBe(30);
  });

  it('holds a stars jump the battles cannot explain, and logs it in held.json', () => {
    const { b, lines } = boards();
    b.post(ID, save({ stars: 30, runs: 60 }), NOW);
    b.post(ID, save({ stars: 90, runs: 62 }), NOW + 10 * MIN_RUN_MS);
    expect(b.boards.stars.find((e) => e.id === ID)?.score).toBe(30);
    expect(lines.some((l) => l.includes('held (stars over runs)'))).toBe(true);
    const held = JSON.parse(String(fakeFs.readFileSync('/data/boards/held.json')));
    expect(held[ID]).toMatchObject({ why: 'stars over runs', was: 30, claim: 90, runs: 62 });
    // played on, the stars come in
    b.post(ID, save({ stars: 90, runs: 90 }), NOW + 40 * MIN_RUN_MS);
    expect(b.boards.stars.find((e) => e.id === ID)?.score).toBe(90);
  });

  it(`keeps the latest ${MAX_HELD} held posts`, () => {
    const { b } = boards();
    for (let i = 0; i < MAX_HELD + 2; i++) b.hold(other(i), { why: 'x', at: NOW, was: 0, claim: 9, runs: 1 });
    const held = JSON.parse(String(fakeFs.readFileSync('/data/boards/held.json')));
    expect(Object.keys(held)).toHaveLength(MAX_HELD);
    expect(held[other(0)]).toBeUndefined();
    expect(held[other(MAX_HELD + 1)]).toBeDefined();
  });
});
