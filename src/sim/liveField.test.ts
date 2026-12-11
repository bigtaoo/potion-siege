import { describe, expect, it } from 'vitest';
import { claimBonus, claimTask, parseDaily, rollDay } from './daily';
import { newMeta, parseMeta, SAVE_VERSION, type MetaSave } from './meta';
import { claimWeekTask, parseWeek, rollWeek, WEEK_TASKS } from './week';

// S20's part of the main chunk's save (design §6): `live` carried as stored, three counts for the
// pass, and the version one up so an older build (an OTA rollback) keeps `live` through `carry`.

describe('the live field', () => {
  it('a v3 save reads with no live field and is written back at this version', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(4);
    const m = parseMeta(JSON.stringify({ ...newMeta(), v: 3, live: undefined }));
    expect(m.v).toBe(SAVE_VERSION);
    expect('live' in m).toBe(false);
  });

  it('is carried as stored, whatever is in it (the live chunk parses it)', () => {
    const live = { hw: 5, ev: { gear1: { coins: 40, odd: [1] } }, later: 'x' };
    const m = parseMeta(JSON.stringify({ ...newMeta(), live }));
    expect(JSON.parse(JSON.stringify(m)).live).toEqual(live);
  });

  it('drops a live field that is not an object', () => {
    for (const live of [[1, 2], 'x', 7, null]) expect(parseMeta(JSON.stringify({ ...newMeta(), live })).live).toBeUndefined();
  });

  it('survives a newer build and back (the rollback case), claims and all', () => {
    const live = { hw: 9, pass: { season: 1, got: 7 }, ev: { gear1: { coins: 3, buy: [2], done: true } } };
    const newer = { ...newMeta(), v: SAVE_VERSION + 1, live, later: { a: 1 } };
    let m = parseMeta(JSON.stringify(newer));
    for (let i = 0; i < 2; i++) m = parseMeta(JSON.stringify(m));
    const again = JSON.parse(JSON.stringify(m)) as Record<string, unknown>;
    expect([again.v, again.live, again.later]).toEqual([SAVE_VERSION + 1, live, { a: 1 }]);
  });
});

/** A save on `day` with today's tasks all done. */
function doneDay(day: string): MetaSave {
  const m = newMeta();
  rollDay(m, day);
  for (const t of m.daily.tasks) t.progress = 1e6;
  return m;
}

describe('the pass counts', () => {
  it('daily.done counts each task claimed once, allDone each day all three were', () => {
    const m = doneDay('2026-12-10');
    for (let i = 0; i < m.daily.tasks.length; i++) claimTask(m, i);
    claimTask(m, 0);
    claimBonus(m);
    claimBonus(m);
    expect([m.daily.done, m.daily.allDone]).toEqual([m.daily.tasks.length, 1]);
    // a new day keeps the totals
    rollDay(m, '2026-12-11');
    expect([m.daily.done, m.daily.allDone]).toEqual([m.daily.tasks.length, 1]);
  });

  it('week.done counts weekly claims and outlives the week', () => {
    const m = newMeta();
    rollWeek(m, '2026-12-07');
    m.alchemy.week.best = 999;
    m.alchemy.week.reactions = 1e6;
    m.alchemy.week.challenges = 7;
    m.alchemy.week.kinds = [];
    const paid = WEEK_TASKS.filter((id) => claimWeekTask(m, id) > 0).length;
    expect(paid).toBeGreaterThan(0);
    expect(m.alchemy.week.done).toBe(paid);
    rollWeek(m, '2026-12-14');
    expect([m.alchemy.week.claimed, m.alchemy.week.done]).toEqual([[], paid]);
  });

  it('reads as 0 when missing or broken, and a fraction is floored', () => {
    expect([parseDaily({}).done, parseDaily({ allDone: -3 }).allDone, parseWeek({ done: 'x' }).done]).toEqual([0, 0, 0]);
    expect([parseDaily({ done: 12, allDone: 4 }).done, parseWeek({ done: 5 }).done]).toEqual([12, 5]);
    expect(parseDaily({ done: 1.5 }).done).toBe(1);
  });
});
