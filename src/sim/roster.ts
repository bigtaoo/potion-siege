// The potions a save has: which are open (the starting four, those a stage's first clear unlocks
// and those bought early in the shop), the four taken into battle and their levels.

import { cardsShort, payCards } from './cards';
import { spendCrystals } from './economy';
import { unlockLevel } from './heroUnlock';
import type { MetaSave } from './metaSchema';
import { BALANCE, HERO_KINDS, LINEUP, type HeroKind } from './types';

/** Crystals to go from `level` to the next, or null at the top. */
export function heroCost(level: number): number | null {
  const M = BALANCE.meta;
  if (level >= M.heroMax) return null;
  return Math.round((M.heroCost.base * M.heroCost.growth ** (level - 1)) / 5) * 5;
}

/** Whether the player can level `kind` up now: open, below the top, and both its crystals and its cards at hand. */
export function canLevel(m: MetaSave, kind: HeroKind): boolean {
  const cost = heroCost(m.heroes[kind]);
  return heroUnlocked(m, kind) && cost !== null && m.crystals >= cost && cardsShort(m, kind) === 0;
}

/** The player's upgrade: the next level's crystals and cards. */
export function buyHero(m: MetaSave, kind: HeroKind): boolean {
  if (!canLevel(m, kind)) return false;
  payCards(m, kind);
  return raiseHero(m, kind);
}

/** A level for crystals alone: the model players of the balance curves (scripts/) and the setups
 *  they are built from, whose pace the cards must not move. */
export function raiseHero(m: MetaSave, kind: HeroKind): boolean {
  const cost = heroCost(m.heroes[kind]);
  if (!heroUnlocked(m, kind) || cost === null || !spendCrystals(m, cost)) return false;
  m.heroes[kind]++;
  return true;
}

/** The stage whose first clear unlocks a potion outside the starting lineup, or null. */
export function unlockStage(kind: HeroKind): number | null {
  return LINEUP.includes(kind) ? null : (BALANCE.heroes[kind].unlockStage ?? null);
}

/** The potions unlocked by first clears up to `stage`. */
export function stageUnlocks(stage: number): HeroKind[] {
  return HERO_KINDS.filter((k) => {
    const s = unlockStage(k);
    return s !== null && s <= stage;
  });
}

/** The tower floor whose first reaching unlocks a potion (S18's batch 2), or null. */
export function unlockFloor(kind: HeroKind): number | null {
  const h = BALANCE.heroes[kind];
  return 'unlockFloor' in h ? h.unlockFloor : null;
}

/** The potions unlocked by reaching `floor` of the tower. */
export function floorUnlocks(floor: number): HeroKind[] {
  return HERO_KINDS.filter((k) => {
    const f = unlockFloor(k);
    return f !== null && f <= floor;
  });
}

/** Whether a potion can be played and levelled: the starting four, and those unlocked since. */
export function heroUnlocked(m: MetaSave, kind: HeroKind): boolean {
  return LINEUP.includes(kind) || m.unlocked.includes(kind);
}

/** The one place a potion gets unlocked: a stage's first clear, a tower floor, or the shop. False when it was
 *  open already. */
export function unlockHero(m: MetaSave, kind: HeroKind): boolean {
  if (heroUnlocked(m, kind)) return false;
  m.unlocked.push(kind);
  liftUnlocked(m, kind);
  return true;
}

/** Raises a newly unlocked potion to its starting level (heroUnlock.ts). */
export function liftUnlocked(m: MetaSave, kind: HeroKind): void {
  m.heroes[kind] = unlockLevel(m, kind);
}

/** A rebrew sets every potion back to its level in a fresh save. */
export function resetHeroes(m: MetaSave, fresh: MetaSave): void {
  for (const k of HERO_KINDS) m.heroes[k] = fresh.heroes[k];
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
  return BALANCE.shop.unlock[kind] ?? null;
}

/** Buys a locked potion early; false when it is open already, not sold or too dear. */
export function buyUnlock(m: MetaSave, kind: HeroKind): boolean {
  const price = unlockPrice(kind);
  if (price === null || heroUnlocked(m, kind) || !spendCrystals(m, price)) return false;
  return unlockHero(m, kind);
}
