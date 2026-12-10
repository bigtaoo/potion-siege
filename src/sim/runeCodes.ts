// A rune's number read back (S19): its kind × 4 + its tier. Only the lazy chunks name the kinds
// (the panel, the show, the stone, the rolls), so this file stays out of the main chunk: import
// it from nothing the main chunk loads (runeSave.ts parses by number alone).

import { RUNE_TIERS } from './runeSave';

/** The six kinds, in the order their numbers use. */
export const RUNE_KINDS = ['swift', 'keen', 'sweep', 'hunter', 'bulwark', 'resonance'] as const;
export type RuneKind = (typeof RUNE_KINDS)[number];

export const runeKind = (r: number): RuneKind => RUNE_KINDS[Math.floor(r / RUNE_TIERS)];
export const runeTier = (r: number): number => r % RUNE_TIERS;
export const runeOf = (kind: number, tier: number): number => kind * RUNE_TIERS + tier;
