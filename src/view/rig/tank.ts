// The steam tank's rig: enemyPose rumbles it along on its tracks as one piece, the turret rocks on
// the hull a beat behind the rumble, and its two stacks chug up and down in turn, even standing.

import type { Rig, RigData } from './rig';
import data from './tank.json';

export const TANK_RIG = data as RigData;

/** The parts in the order tank.json draws them. */
export const PART = { hull: 0, stackL: 1, stackR: 2, turret: 3 } as const;

/** Poses `rig` at phase `s` of its rumble (enemyGait.stepPhase) and battle time `t` (seconds). */
export function tankRumble(rig: Rig, s: number, t: number): void {
  const p = rig.pose;
  const turret = p[PART.turret];
  turret.y = -Math.abs(Math.sin(s * 3 - 0.6)) * 4;
  turret.rot = Math.sin(s * 1.5) * 0.025;
  // the engine keeps running whether it moves or not
  p[PART.stackL].y = -Math.abs(Math.sin(t * 6)) * 7;
  p[PART.stackR].y = -Math.abs(Math.cos(t * 6)) * 7;
}
