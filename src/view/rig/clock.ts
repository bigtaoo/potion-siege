// The clock's rig and how it walks: the grandfather clock waddles on its two stubby feet, snapping
// over onto one like its pendulum, tick, then the other, tock, the foot it comes off lifting clear.

import type { Rig, RigData } from './rig';
import data from './clock.json';

export const CLOCK_RIG = data as RigData;

/** The parts in the order clock.json draws them. */
export const PART = { footL: 0, footR: 1, case: 2 } as const;

/** Poses `rig` at phase `s` of the walk (enemyGait.standPhase): a step every π, both feet down at
 *  each multiple of it. */
export function clockWalk(rig: Rig, s: number): void {
  const p = rig.pose;
  const rock = Math.sin(s);
  // it snaps from side to side rather than swaying, and hops a little as it goes over
  const tick = Math.tanh(3 * rock);
  const c = p[PART.case];
  c.rot = tick * 0.07;
  c.x = tick * 8;
  c.y = -Math.abs(rock) * 16;
  // the foot it leans away from lifts; the other stays planted where it was, flat on the ground
  foot(rig, PART.footL, Math.max(0, rock), 1);
  foot(rig, PART.footR, Math.max(0, -rock), -1);
}

/** One foot `lift` 0-1 off the ground, held level and back where it stood whatever the case
 *  does (Rig.plant: a foot left under a case that leans would sink into the ground at one end);
 *  `side` -1 or 1 tips its toe out. */
function foot(rig: Rig, at: number, lift: number, side: number): void {
  rig.plant(at, lift * 20, lift * 0.25 * side);
}
