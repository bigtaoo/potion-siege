import { describe, expect, it } from 'vitest';
import { TRACK_IDS } from './music';
import { FADE, FOLLOWS, handover, KEEP_MAX, keepNow, spare } from './musicPlan';

describe('what follows each loop', () => {
  it('names only other loops, and every scene can reach the result tunes through a battle', () => {
    for (const id of TRACK_IDS) {
      expect(FOLLOWS[id]).not.toContain(id);
      expect(new Set(FOLLOWS[id]).size).toBe(FOLLOWS[id].length);
    }
    expect(FOLLOWS.battle).toEqual(expect.arrayContaining(['boss', 'victory', 'defeat']));
    expect(FOLLOWS.boss.slice(0, 2)).toEqual(['victory', 'defeat']);
  });
});

describe('the hand-over', () => {
  it('the first loop comes in at twice the pace, silence fades out', () => {
    expect(handover(null, 'workshop')).toEqual({ out: 0, wait: 0, in: FADE / 2 });
    expect(handover('battle', null)).toEqual({ out: FADE, wait: 0, in: 0 });
  });

  it('a boss cuts in fast, a result waits for its sting, the rest crossfade', () => {
    expect(handover('battle2', 'boss')).toEqual({ out: 0.8, wait: 0, in: 0.6 });
    for (const end of ['victory', 'defeat'] as const) expect(handover('boss', end)).toEqual({ out: 0.5, wait: 1.7, in: 1 });
    expect(handover('victory', 'workshop2')).toEqual({ out: FADE, wait: 0, in: FADE });
  });

  it('the old loop is always gone before a waiting one starts', () => {
    for (const from of TRACK_IDS) for (const to of TRACK_IDS) {
      const h = handover(from, to);
      if (h.wait > 0) expect(h.out).toBeLessThanOrEqual(h.wait);
    }
  });
});

describe('what is kept', () => {
  it('keeps the wanted and the playing loop with what may follow each', () => {
    expect([...keepNow('boss', null)].sort()).toEqual(['battle', 'battle2', 'boss', 'defeat', 'victory']);
    expect(keepNow(null, null).size).toBe(0);
    expect(keepNow('workshop', 'victory').has('workshop2')).toBe(true);
  });

  it('lets go of the oldest loops not kept, down to the cap', () => {
    expect(spare(['workshop', 'battle'], new Set())).toEqual([]);
    const held = ['workshop', 'workshop2', 'battle', 'battle2', 'boss', 'victory', 'defeat'] as const;
    expect(spare(held, new Set(['boss', 'victory', 'defeat', 'workshop']))).toEqual(['workshop2', 'battle']);
    expect(held.length - spare(held, new Set()).length).toBe(KEEP_MAX);
  });

  it('keeps more than the cap rather than drop a loop that is kept', () => {
    const held = ['workshop', 'workshop2', 'battle', 'battle2', 'boss', 'victory'] as const;
    expect(spare(held, new Set(held))).toEqual([]);
  });
});
