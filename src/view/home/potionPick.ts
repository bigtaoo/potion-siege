// What the potions tab points out: the next milestone of a potion, and the one level-up worth
// buying first among the fielded four. The tab's "推荐" tag and every hand at a potion's price
// (the home guide, the one-time upgrade pointer, view/nudges.ts lineupUpgrade) mark this one.

import { canLevel, heroCost, type MetaSave } from '../../sim/meta';
import { MILESTONES, type Milestone } from '../../sim/skills';
import type { HeroKind } from '../../sim/types';

/** The first milestone a potion has not reached, null once it has them all. */
export function nextMilestone(m: MetaSave, kind: HeroKind): Milestone | null {
  return MILESTONES[kind]?.find((s) => s.level > m.heroes[kind]) ?? null;
}

/** The fielded potion to level next, among those the crystals and cards at hand pay for while there are
 *  any (else among all four, the one to save up for): one a single level short of a milestone
 *  (the cheapest of those), else the cheapest, the lineup's order breaking ties; null when none
 *  of the four can be levelled. */
export function recommendedHero(m: MetaSave): HeroKind | null {
  const cost = (k: HeroKind) => heroCost(m.heroes[k]);
  const open = m.lineup.filter((k) => cost(k) !== null);
  if (open.length === 0) return null;
  const paid = open.filter((k) => canLevel(m, k));
  const base = paid.length > 0 ? paid : open;
  const close = base.filter((k) => nextMilestone(m, k)?.level === m.heroes[k] + 1);
  const pool = close.length > 0 ? close : base;
  return pool.reduce((a, b) => (cost(b)! < cost(a)! ? b : a));
}

/** The recommended potion when the crystals and cards at hand pay for its level, else null. */
export function affordablePick(m: MetaSave): HeroKind | null {
  const k = recommendedHero(m);
  return k !== null && canLevel(m, k) ? k : null;
}
