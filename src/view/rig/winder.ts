// The winder's rig: the spider itself scuttles as one piece (enemyPose), but the key on its back
// sways as it goes and swings right over each time it winds the others back.

import type { Rig, RigData } from './rig';
import data from './winder.json';

export const WINDER_RIG = data as RigData;

/** The parts in the order winder.json draws them. */
export const PART = { ring: 0, body: 1 } as const;

/** Poses `rig` at phase `s` of the scuttle (enemyGait.stepPhase), `jolt` 0-1 through the wind
 *  (enemyGait.winderJolt). */
export function winderWind(rig: Rig, s: number, jolt: number): void {
  // it sways with the scuttle, and the wind itself hauls it right over
  rig.pose[PART.ring].rot = Math.sin(s * 2 - 0.8) * 0.12 + jolt * 0.35;
}
