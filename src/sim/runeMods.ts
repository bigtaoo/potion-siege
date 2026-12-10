// What the runes on a battle's potions do (S19, ref/design/s19-runes.md §三): each kind a bonus
// in permille by its tier, worked out once per potion into the battle's integer mods (fixedMods.ts).
// The hooks read them where the effect lands: the cooldown and the crit roll (shots.ts), the hit
// (damage.ts harm) and the reaction's power (reactionPower.ts).

import type { HeroKind } from './types';

/** Permille by tier (common..legendary), in RUNE_KINDS order: swift (fire rate), keen (crit
 *  chance points), sweep (vs normal enemies), hunter (vs bosses and elites), bulwark (vs enemies
 *  at the wall), resonance (power of the reactions it sets off). The design's values × 0.7: × 1 went
 *  over the cap (`npm run runes`: campaign +20.4%), × 0.9 brought casual's stage 50 to day 22 (`npm run economy`). */
export const RUNE_VALUES: readonly (readonly number[])[] = [
  [14, 21, 28, 35],
  [14, 21, 28, 35],
  [21, 28, 35, 42],
  [35, 56, 77, 105],
  [28, 42, 63, 84],
  [35, 56, 77, 105],
];

/** Rune `code`'s bonus in permille (0 for a code out of range). */
export const runeValue = (code: number): number => (Number.isInteger(code) && code >= 0 && code < 24 ? RUNE_VALUES[code >> 2][code & 3] : 0);

/** A potion's six bonuses in permille, in RUNE_KINDS order. */
export type RuneFx = number[];

/** Each potion's bonuses, by its kind; a potion without runes has none. */
export type RuneFxs = Partial<Record<HeroKind, RuneFx>>;

/** The bonuses of each potion with runes in `runes` (the setup's; codes kind × 4 + tier). A code
 *  out of range counts nothing. */
export function runeFx(runes: Partial<Record<HeroKind, readonly number[]>> | undefined): RuneFxs {
  const out: RuneFxs = {};
  for (const [k, list] of Object.entries(runes ?? {}) as [HeroKind, readonly number[]][]) {
    const fx = [0, 0, 0, 0, 0, 0];
    for (const r of list) {
      const v = runeValue(r);
      if (v) fx[r >> 2] += v;
    }
    out[k] = fx;
  }
  return out;
}

const NONE: RuneFx = [0, 0, 0, 0, 0, 0];

/** Potion `kind`'s bonuses in a battle's `rune` mods: none for no potion or one without runes.
 *  One read for every hook, short in the main chunk (an optional chain there is long). */
export const fxOf = (rune: RuneFxs, kind: HeroKind | undefined): RuneFx => (kind && rune[kind]) || NONE;
