// The potions a save has: which are open (the starting four, those a stage's first clear unlocks
// and those bought early in the shop), the four taken into battle and their levels.

import { liftUnlocked } from './heroUnlock';
import type { MetaSave } from './metaSchema';
import { BALANCE, HERO_KINDS, LINEUP, type HeroKind } from './types';

/** Crystals to go from `level` to the next, or null at the top. */
export function heroCost(level: number): number | null {
  const M = BALANCE.meta;
  if (level >= M.heroMax) return null;
  return Math.round((M.heroCost.base * M.heroCost.growth ** (level - 1)) / 5) * 5;
}

export function buyHero(m: MetaSave, kind: HeroKind): boolean {
  const cost = heroCost(m.heroes[kind]);
  if (!heroUnlocked(m, kind) || cost === null || !(m.crystals >= cost)) return false;
  m.crystals -= cost;
  m.heroes[kind]++;
  return true;
}

/** The stage whose first clear unlocks a potion outside the starting lineup, or null. */
export function unlockStage(kind: HeroKind): number | null {
  const h = BALANCE.heroes[kind] as { unlockStage?: number };
  return LINEUP.includes(kind) ? null : (h.unlockStage ?? null);
}

/** The potions unlocked by first clears up to `stage`. */
export function stageUnlocks(stage: number): HeroKind[] {
  return HERO_KINDS.filter((k) => {
    const s = unlockStage(k);
    return s !== null && s <= stage;
  });
}

/** Whether a potion can be played and levelled: the starting four, and those unlocked since. */
export function heroUnlocked(m: MetaSave, kind: HeroKind): boolean {
  return LINEUP.includes(kind) || m.unlocked.includes(kind);
}

/** The one place a potion gets unlocked: a stage's first clear, or the shop. False when it was
 *  open already. */
export function unlockHero(m: MetaSave, kind: HeroKind): boolean {
  if (heroUnlocked(m, kind)) return false;
  m.unlocked.push(kind);
  liftUnlocked(m, kind);
  return true;
}

/** Swaps `out` of the lineup for `into`, which takes its place; false (nothing changes) unless
 *  `out` is in the lineup and `into` is an unlocked potion that is not. */
export function swapLineup(m: MetaSave, out: HeroKind, into: HeroKind): boolean {
  const i = m.lineup.indexOf(out);
  if (i < 0 || m.lineup.includes(into) || !heroUnlocked(m, into)) return false;
  m.lineup[i] = into;
  return true;
}

/** Unlocked potions left out of the lineup, in hero order. */
export function benched(m: MetaSave): HeroKind[] {
  return HERO_KINDS.filter((k) => heroUnlocked(m, k) && !m.lineup.includes(k));
}

/** The crystal price of unlocking a potion early in the shop, or null when it is not sold. */
export function unlockPrice(kind: HeroKind): number | null {
  return (BALANCE.shop.unlock as Partial<Record<HeroKind, number>>)[kind] ?? null;
}

/** Buys a locked potion early; false when it is open already, not sold or too dear. */
export function buyUnlock(m: MetaSave, kind: HeroKind): boolean {
  const price = unlockPrice(kind);
  if (price === null || heroUnlocked(m, kind) || !(m.crystals >= price)) return false;
  m.crystals -= price;
  return unlockHero(m, kind);
}
