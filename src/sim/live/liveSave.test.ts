import { describe, expect, it } from 'vitest';
import { goodEvent } from '../../../server/test/eventFixtures';
import { newRec as recOf, tableEvents } from './events';
import { MAX_EV, MAX_OLD, newLive, parseLive, trimLive } from './liveSave';
import { newPass } from './pass';

const newRec = () => recOf(tableEvents([goodEvent()])[0]);

describe('parseLive', () => {
  it('reads nothing as a fresh record, and a good record as itself', () => {
    for (const raw of [undefined, null, 5, 'x', []]) expect(parseLive(raw)).toEqual(newLive());
    const good = {
      hw: Date.UTC(2027, 0, 11),
      runs: 4,
      pass: { ...newPass(2, { dailyDone: 3 }), got: 5, quests: 3, badges: [1] },
      ev: { ev2701gear: { ...newRec(), coins: 9, buy: [1, 0], day: 2, runs: 1, best: 12 }, ev2612old: { ...newRec(), done: true as const } },
      old: ['ev2611a'],
      marks: ['ev2612old'],
    };
    expect(parseLive(JSON.parse(JSON.stringify(good)))).toEqual(good);
  });

  it('clamps what is broken and drops what is not a record', () => {
    const got = parseLive({
      hw: -5,
      runs: 'x',
      pass: { season: 1e9, snap: { a: -3, [`k${'x'.repeat(30)}`]: 1 }, got: 2 ** 40, quests: 999, paid: 7, badges: [3, 3, 'a', -1] },
      ev: { 'BAD ID': { coins: 1 }, ev1: 5, good1: { coins: 1e12, buy: [200, -1, 'x'], day: 500, done: 'yes' } },
      old: ['good1', 'ok1', 'ok1', 7, 'NO'],
      marks: ['a', 'ok2', 'ok2', null],
    });
    expect(got.hw).toBe(0);
    expect(got.runs).toBe(0);
    expect(got.pass).toEqual({ season: 9999, snap: { a: 0 }, got: (1 << 30) - 1, quests: 255, badges: [3] });
    expect(got.ev).toEqual({ good1: { coins: 1e7, buy: [99, 0, 0], day: 99, runs: 0, best: 0, closes: 0 } });
    expect(got.old).toEqual(['ok1']);
    expect(got.marks).toEqual(['ok2']);
  });

  it('keeps the latest six records and moves older ended ones to the id list', () => {
    const ev: Record<string, ReturnType<typeof newRec>> = {};
    for (let i = 0; i < 9; i++) ev[`ev${i}aa`] = i === 1 ? newRec() : { ...newRec(), done: true };
    const old = Array.from({ length: MAX_OLD }, (_, i) => `old${i}`);
    const out = trimLive({ ...newLive(), ev, old });
    expect(Object.keys(out.ev)).toEqual(['ev1aa', 'ev3aa', 'ev4aa', 'ev5aa', 'ev6aa', 'ev7aa', 'ev8aa']);
    expect(Object.keys(out.ev).filter((id) => out.ev[id].done)).toHaveLength(MAX_EV);
    expect(out.old.slice(-2)).toEqual(['ev0aa', 'ev2aa']);
    expect(out.old).toHaveLength(MAX_OLD);
    const few = { ...newLive(), ev: { ev1aa: newRec() } };
    expect(trimLive(few)).toBe(few);
  });
});
