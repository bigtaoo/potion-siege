// The new potions' bits of state: on an enemy (Enemy.k2), on the battle (Battle.k2), and the
// talents and perks they read from the battle's setup.

import type { Battle } from '../battle';
import type { K2Battle, K2State, Kind2 } from '../kinds2Hooks';
import { perkWeight } from '../latePerks';
import { pm } from '../math/fixed';
import type { Enemy } from '../types';
import N from './kinds2.json';

export { N };

/** `e`'s state, made on the first touch. */
export function k2Of(e: Enemy): K2State {
  return (e.k2 ??= { soak: 0, earth: 0, hex: 0, hexTime: 0, stun: 0, blind: 0, tremor: 0, blight: false });
}

/** The battle's ground and later quakes, made on the first. */
export function groundOf(b: Battle): K2Battle {
  return (b.k2 ??= { pools: [], later: [] });
}

/** Whether `kind`'s talent `opt` of tier `tier` (0: Lv 10, 1: Lv 20) is on: picked on its tier,
 *  or both of that tier taken at Lv 30. */
export function talent(b: Battle, kind: Kind2, tier: 0 | 1, opt: 0 | 1): boolean {
  const p = b.setup.talents?.[kind];
  return !!p && (p[tier] === opt || p[2] === tier);
}

/** How many times the Lv 10 perk of `kind` counts (latePerks.ts: 1.5 with the deep one). */
export function perk(b: Battle, kind: Kind2): number {
  return perkWeight(b.perks, `${kind}Plus`, kind);
}

/**
 * The hex's ceiling in permille: its own (the rust's before the poison retune lowered `rustMax`),
 * or the rust's when the poison's cards lift that higher (the two never stack: damage.ts takes the larger).
 */
export function hexCap(b: Battle): number {
  return Math.max(b.fixed.rustStep * b.mods.rustMax, pm(N.heroes.umbra.hexMax));
}

export const live = (e: Enemy): boolean => e.hp > 0;

/** The elements of the new potions `e` carries. */
export const soaked = (e: Enemy): boolean => (e.k2?.soak ?? 0) > 0;
export const earthy = (e: Enemy): boolean => (e.k2?.earth ?? 0) > 0;
export const hexed = (e: Enemy): boolean => (e.k2?.hexTime ?? 0) > 0;
