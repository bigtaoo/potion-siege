// Which art an enemy is drawn with: its kind's own, or for a boss in its second state the art of
// that state (the tripod without its jar, the gear king's bare core). Each look is cut for a rig
// of its own (rig/rigs.ts).

import type { EnemyKind } from '../sim/types';

export type ArtLook = EnemyKind | 'tripod_bare' | 'gear_core';

/** The look `kind` is drawn in, `e` (when given) picking a boss's second state. */
export function artLook(kind: EnemyKind, e?: { shieldMax?: number; shield?: number; core?: boolean }): ArtLook {
  if (kind === 'tripod' && e?.shieldMax && !e.shield) return 'tripod_bare';
  if (kind === 'gear' && e?.core) return 'gear_core';
  return kind;
}
