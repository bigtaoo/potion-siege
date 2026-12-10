import { describe, expect, it } from 'vitest';
import { newMeta } from '../metaSchema';
import { REACTION_IDS } from '../types';
import { liveCounters } from './counters';

describe("the pass's counters", () => {
  it('reads each from the save', () => {
    const m = newMeta();
    m.achievements.stats.merges = 40;
    m.achievements.stats.kills = 900;
    const [a, b] = REACTION_IDS;
    m.achievements.stats.reactions[a] = 3;
    m.achievements.stats.reactions[b] = 4;
    m.runs = 12;
    m.stars.normal[0] = 3;
    m.stars.normal[4] = 2;
    m.stars.hard[1] = 1;
    m.cards.n = 6;
    m.cleared = 9;
    m.alchemy.week.best = 14;
    m.challenge.best = 22;
    m.daily.done = 5;
    m.daily.allDone = 1;
    m.alchemy.week.done = 2;
    const levels = Object.values(m.heroes).reduce((a, b) => a + b, 0);
    expect(liveCounters(m)).toEqual({
      dailyDone: 5, dailyAllDone: 1, weekDone: 2, merges: 40, kills: 900, reactions: 7, runs: 12,
      stars: 5, hardStars: 1, chests: 6, cleared: 9, weekBest: 14, challengeBest: 22, heroLevels: levels,
    });
    m.heroes.fire += 2;
    expect(liveCounters(m).heroLevels).toBe(levels + 2);
  });
});
