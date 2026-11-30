// The bare gear core's rig: the core hops and rocks along on its legs, and the tips of those
// patter under it, one side lifting while the other stays planted on the ground.

import type { Rig, RigData } from './rig';
import data from './gearCore.json';

export const GEAR_CORE_RIG = data as RigData;

/** The parts in the order gearCore.json draws them. */
export const PART = { legsL: 0, legsR: 1, body: 2 } as const;

/** How high the core hops each patter, in art pixels: about 10 world units at a gear's size. */
const HOP = 18;

/** Poses `rig` at phase `s` of its scurry (enemyGait.stepPhase): a patter every π/2, the core
 *  hopping and leaning onto the side still down, whose legs stay where they stand. */
export function gearCorePatter(rig: Rig, s: number): void {
  const side = Math.sin(s * 2);
  const body = rig.pose[PART.body];
  body.x = 0;
  body.y = -Math.abs(side) * HOP;
  body.rot = side * 0.06;
  rig.plant(PART.legsL, Math.max(0, side) * 14, -Math.max(0, side) * 0.08);
  rig.plant(PART.legsR, Math.max(0, -side) * 14, Math.max(0, -side) * 0.08);
}
