// The tripod's rig and how it walks: the jar rides on three legs that step one at a time, left,
// middle, right, the jar lifting and leaning as each comes off the ground. With its jar or bare,
// the two looks are cut alike, so one clip walks both.

import type { Rig, RigData } from './rig';
import data from './tripod.json';
import bare from './tripodBare.json';

export const TRIPOD_RIG = data as RigData;
export const TRIPOD_BARE_RIG = bare as RigData;

/** The parts in the order tripod.json (and tripodBare.json) draws them. */
export const PART = { legM: 0, legL: 1, legR: 2, top: 3 } as const;

const THIRD = (2 * Math.PI) / 3;

/** 0-1: how far leg `i` (0 left, 1 middle, 2 right) is off the ground at phase `s`: each one steps
 *  for a third of the 2π the three of them take, and never two at once. */
export function tripodLift(s: number, i: number): number {
  return Math.max(0, (Math.cos(s - i * THIRD) - 0.5) / 0.5);
}

/** `s` moved to the nearest phase with all three legs down, for a tripod that has stopped. */
export function tripodPlanted(s: number): number {
  return Math.round((s - Math.PI / 3) / THIRD) * THIRD + Math.PI / 3;
}

/** Poses `rig` at phase `s` of the walk (enemyGait.stepPhase). */
export function tripodWalk(rig: Rig, s: number): void {
  const p = rig.pose;
  const lifts = [tripodLift(s, 0), tripodLift(s, 1), tripodLift(s, 2)];
  // the jar rises with whichever leg is up and leans away from it, onto the two still down
  const lean = lifts[0] - lifts[2];
  const top = p[PART.top];
  top.y = -Math.max(...lifts) * 12;
  top.x = lean * 6;
  top.rot = lean * 0.05;
  leg(rig, PART.legL, lifts[0], 0.14);
  leg(rig, PART.legM, lifts[1], 0);
  leg(rig, PART.legR, lifts[2], -0.14);
}

/** One leg `lift` 0-1 off the ground, swung out by `out` as it goes; a leg that is down stays
 *  where it stood whatever the jar does (Rig.plant). */
function leg(rig: Rig, at: number, lift: number, out: number): void {
  rig.plant(at, lift * 22, lift * out);
}
