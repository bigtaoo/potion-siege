// Which enemies are drawn as a cutout rig, and the rig for the texture the battle has baked.
// A rig is cut out of its baked texture (see rig.ts), so there is one per kind per look: grey,
// each chapter's metal, and an elite's. They are few and small (nine sub-textures sharing the
// baked image), and they go when the look they came from does.

import type { Texture } from 'pixi.js';
import type { EnemyKind } from '../../sim/types';
import { GRUNT_RIG, PART } from './grunt';
import { Rig, type RigData, rigFits } from './rig';

/** Each rigged kind: how its art is cut, and the parts its walk poses, by the index it poses
 *  them by. A cut that does not hold those parts in that order is not used at all. */
const RIGGED: Partial<Record<EnemyKind, { data: RigData; at: Record<string, number> }>> = {
  grunt: { data: GRUNT_RIG, at: PART },
};

/** One rig per kind per texture: two kinds can be drawn with the same texture (the art as it
 *  comes, when a look cannot be baked), and each wants its own cut of it. */
const made = new Map<EnemyKind, WeakMap<Texture, Rig>>();

/** The rig for `kind` drawn with `tex`, or undefined for a kind that has none. */
export function rigFor(kind: EnemyKind, tex: Texture): Rig | undefined {
  const rigged = RIGGED[kind];
  if (!rigged || !rigFits(rigged.data, rigged.at)) return undefined;
  let byTex = made.get(kind);
  if (!byTex) made.set(kind, (byTex = new WeakMap()));
  let rig = byTex.get(tex);
  if (!rig) byTex.set(tex, (rig = new Rig(rigged.data, tex)));
  return rig;
}
