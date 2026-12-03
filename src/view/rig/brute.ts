// The brute's rig and how it walks: all that weight heaves from one foot to the other, the
// shoulders rolling further than the hips and the fists swinging a beat behind the arms.

import type { Rig, RigData } from './rig';
import data from './brute.json';

export const BRUTE_RIG = data as RigData;

/** The parts in the order brute.json draws them. A fist rests against its leg along a slant, so
 *  each side is cut along the gap in two boxes, the second riding the first unposed: a box cut
 *  straight down would leave a sliver of fist on the hips (or of leg on the fist) as it swings. */
export const PART = {
  head: 0, armL: 1, fistL: 2, fistL2: 3, armR: 4, fistR: 5, fistR2: 6, torso: 7, hips: 8, hipsL: 9, hipsR: 10,
} as const;

/** Poses `rig` at phase `s` of the walk (enemyGait.stepPhase): a step every π. */
export function bruteWalk(rig: Rig, s: number): void {
  const p = rig.pose;
  const rock = Math.sin(s);
  const hop = Math.abs(rock);
  // it barely leaves the ground: the weight heaves sideways onto each foot in turn
  const h = p[PART.hips];
  h.rot = rock * 0.05;
  h.x = rock * 9;
  h.y = -hop * 5;
  // the shoulders roll on top of that, so the body twists as it goes over
  p[PART.torso].rot = rock * 0.05;
  // the head rides level against both
  const late = Math.sin(s - 0.5);
  p[PART.head].rot = -rock * 0.1 + late * 0.05;
  p[PART.head].y = -Math.abs(late) * 3;
  // the arms swing against each other, late, and the fists trail their own arms
  const swing = Math.sin(s - 0.3);
  p[PART.armL].rot = -rock * 0.1 - swing * 0.16;
  p[PART.armR].rot = -rock * 0.1 + swing * 0.16;
  p[PART.fistL].rot = swing * 0.1;
  p[PART.fistR].rot = -swing * 0.1;
}
