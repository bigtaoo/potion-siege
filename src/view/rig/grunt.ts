// The grunt's rig and how it walks: the clockwork soldier seen head on, rocking from foot to
// foot, its arms swinging against the rock, its head and its wind-up key a beat behind.

import type { Rig, RigData } from './rig';
import data from './grunt.json';

export const GRUNT_RIG = data as RigData;

/** The parts in the order grunt.json draws them. An arm's box would hold the body's own ink beside
 *  it (the shoulders above the arm, the hem below), which would swing off with the arm and leave
 *  a flake behind: those strips are boxes of their own riding the torso unposed, and the wrench,
 *  beside the left shoulder, rides its arm. */
export const PART = {
  key: 0, head: 1, footL: 2, thighL: 3, footR: 4, thighR: 5, armL: 6, wrench: 7, armR: 8, torso: 9,
  shoulderL: 10, shoulderR: 11, hemL: 12, hemR: 13,
} as const;

/** Poses `rig` at phase `s` of the walk (enemyGait.stepPhase): a step every π. */
export function gruntWalk(rig: Rig, s: number): void {
  const p = rig.pose;
  const rock = Math.sin(s);
  const hop = Math.abs(rock);
  // the body rocks onto one foot, then the other, rising a little as it goes over
  const t = p[PART.torso];
  t.rot = rock * 0.07;
  t.x = rock * 7;
  t.y = -hop * 12;
  // the leg it is coming off lifts; both lean back against the rock so the feet stay flat
  leg(rig, PART.thighL, PART.footL, Math.max(0, rock), -rock);
  leg(rig, PART.thighR, PART.footR, Math.max(0, -rock), -rock);
  // the arms hang: they swing opposite the legs and hold still against the rock
  p[PART.armL].rot = -rock * 0.07 - rock * 0.42;
  p[PART.armR].rot = -rock * 0.07 + rock * 0.42;
  // the head and the key follow a beat late, the key wobbling at twice the pace
  const late = Math.sin(s - 0.6);
  p[PART.head].rot = -rock * 0.07 + late * 0.06;
  p[PART.head].y = -Math.abs(late) * 3;
  p[PART.key].rot = Math.sin(s * 2 - 0.9) * 0.45;
}

/** One leg: `lift` 0-1 through its step, leaning `against` the body's rock. */
function leg(rig: Rig, thigh: number, foot: number, lift: number, against: number): void {
  const th = rig.pose[thigh];
  th.rot = against * 0.07 + lift * 0.3;
  th.y = -lift * 24;
  th.x = lift * 7;
  const ft = rig.pose[foot];
  ft.rot = -lift * 0.6;
  ft.y = -lift * 9;
}
