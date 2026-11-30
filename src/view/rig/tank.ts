// The steam tank's rig: enemyPose rumbles it along on its tracks as one piece, the turret rocks on
// the hull a beat behind the rumble and kicks back with each shot it fires into the wall, and the
// caps of its two stacks chug up and down in turn, even standing. What it shows over its parts
// (the wheels turning, the steam, its eyes, the blast) is tankFx.ts.

import { BASH_IMPACT, bashPhase } from '../enemyGait';
import type { Enemy } from '../../sim/types';
import type { Rig, RigData } from './rig';
import data from './tank.json';

export const TANK_RIG = data as RigData;

/** The parts in the order tank.json draws them: the left stack's cap is cut from its body (the
 *  neck), so as it chugs the dome beside it, eyes and all, stays whole. */
export const PART = { hull: 0, neck: 1, dome: 2, stackL: 3, stackR: 4, turret: 5 } as const;

/** 1 as the tank's shot lands on the wall, back to 0 by the next: 0 while it is not at the wall
 *  or is frozen there. */
export function tankKick(e: Enemy, t: number): number {
  if (!e.atWall || e.freezeTime > 0) return 0;
  const c = bashPhase(e, t);
  if (c < BASH_IMPACT) return 0;
  const k = 1 - (c - BASH_IMPACT) / (1 - BASH_IMPACT);
  return k * k;
}

/** Poses `rig` at phase `s` of its rumble (enemyGait.stepPhase) and battle time `t` (seconds),
 *  `kick` of the way back from a shot (tankKick). */
export function tankRumble(rig: Rig, s: number, t: number, kick = 0): void {
  const p = rig.pose;
  const turret = p[PART.turret];
  // back away from the barrel, which points forward and left, and up at the muzzle
  turret.x = kick * 12;
  turret.y = -Math.abs(Math.sin(s * 3 - 0.6)) * 4 - kick * 3;
  turret.rot = Math.sin(s * 1.5) * 0.025 + kick * 0.05;
  // the engine keeps running whether it moves or not
  p[PART.stackL].y = -Math.abs(Math.sin(t * 6)) * 7;
  p[PART.stackR].y = -Math.abs(Math.cos(t * 6)) * 7;
}
