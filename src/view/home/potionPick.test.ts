import { describe, expect, it } from 'vitest';
import { heroCost, newMeta } from '../../sim/meta';
import { MILESTONES } from '../../sim/skills';
import { BALANCE } from '../../sim/types';
import { lineupUpgrade } from '../nudges';
import { affordablePick, nextMilestone, recommendedHero } from './potionPick';

describe("the potions tab's pick", () => {
  it('names the next milestone, none past the last', () => {
    const m = newMeta();
    expect(nextMilestone(m, 'fire')).toBe(MILESTONES.fire[0]);
    m.heroes.fire = BALANCE.meta.heroMax;
    expect(nextMilestone(m, 'fire')).toBeNull();
  });

  it('is the fielded potion a level short of a milestone, else the cheapest', () => {
    const m = newMeta();
    const [a, b] = m.lineup;
    m.heroes[a] = 2;
    expect(recommendedHero(m)).toBe(b);
    m.heroes[a] = MILESTONES[a][0].level - 1;
    expect(recommendedHero(m)).toBe(a);
  });

  it('keeps to what the crystals pay for while any of the four is affordable', () => {
    const m = newMeta();
    const [a, b] = m.lineup;
    m.heroes[a] = MILESTONES[a][0].level - 1;
    m.heroes[b] = 2;
    // the milestone one costs more than the crystals at hand, a cheaper one does not
    m.crystals = heroCost(m.heroes[a])! - 1;
    expect(heroCost(2)!).toBeLessThanOrEqual(m.crystals);
    expect(recommendedHero(m)).not.toBe(a);
    expect(affordablePick(m)).toBe(recommendedHero(m));
    // with nothing affordable the tag names the one to save up for, and no hand points
    m.crystals = 0;
    expect(recommendedHero(m)).toBe(a);
    expect(affordablePick(m)).toBeNull();
  });

  it('is the potion the hands point at, whenever one is affordable', () => {
    const m = newMeta();
    for (let seed = 1; seed <= 200; seed++) {
      for (const [i, k] of m.lineup.entries()) m.heroes[k] = 1 + ((seed * (i + 3) * 7) % 25);
      m.crystals = (seed * 37) % 400;
      const hand = lineupUpgrade(m);
      if (hand !== null) expect(hand).toBe(recommendedHero(m));
    }
  });

  it('is none once the four are maxed', () => {
    const m = newMeta();
    for (const k of m.lineup) m.heroes[k] = BALANCE.meta.heroMax;
    expect(recommendedHero(m)).toBeNull();
  });
});
