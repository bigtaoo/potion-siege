// Potion cards: a level costs this potion's cards besides crystals (ref/design/s17-collection.md).
// The rules every build needs at once (what a level costs, whether a potion can level up, paying
// for it); drawing cards from chests, overflow and shards live in chests.ts, loaded when a chest
// opens, so the main chunk stays small.

import type { MetaSave } from './metaSchema';
import { BALANCE, type HeroKind } from './types';

export const RARITIES = ['common', 'rare', 'epic', 'legendary'] as const;
export type Rarity = (typeof RARITIES)[number];

/** Each potion's rarity: the later a stage unlocks it, the rarer its cards. */
export const RARITY: Record<HeroKind, Rarity> = {
  arcane: 'common',
  fire: 'common',
  ice: 'common',
  lightning: 'common',
  poison: 'rare',
  wind: 'rare',
  light: 'epic',
  metal: 'epic',
  vine: 'legendary',
  tide: 'rare',
  stone: 'epic',
  umbra: 'legendary',
  amber: 'rare',
  comet: 'epic',
  charm: 'legendary',
};

/** Cards `kind` needs to go from `level` to the next; 0 at the top. */
export function cardsFor(kind: HeroKind, level: number): number {
  const C = BALANCE.cards;
  if (level >= BALANCE.meta.heroMax) return 0;
  const band = C.bands[Math.min(C.bands.length - 1, Math.floor((Math.max(1, level) - 1) / 5))];
  return Math.ceil(band / C.tiers[RARITY[kind]].div);
}

/** Cards spent on `kind` from level 1 up to `level`. */
export function cardsTo(kind: HeroKind, level: number): number {
  let n = 0;
  for (let l = 1; l < level; l++) n += cardsFor(kind, l);
  return n;
}

/** Cards still missing for `kind`'s next level, 0 when its pile covers it. */
export function cardsShort(m: MetaSave, kind: HeroKind): number {
  return Math.max(0, cardsFor(kind, m.heroes[kind]) - m.cards.pile[kind]);
}

/** Takes the next level's cards from `kind`'s pile, booked as paid (a rebrew gives them back);
 *  false (nothing taken) when it is short. */
export function payCards(m: MetaSave, kind: HeroKind): boolean {
  if (cardsShort(m, kind) > 0) return false;
  const n = cardsFor(kind, m.heroes[kind]);
  m.cards.pile[kind] -= n;
  m.cards.paid[kind] += n;
  return true;
}
