// The runner's rig and how it runs: the clockwork mouse, light on its feet, bounding down the
// field with its arms pumping and its big head coming down a beat after the rest of it.

import type { Rig, RigData } from './rig';
import data from './runner.json';

export const RUNNER_RIG = data as RigData;

/** The parts in the order runner.json draws them. */
export const PART = { head: 0, footL: 1, footR: 2, armL: 3, armR: 4, torso: 5 } as const;

/** Poses `rig` at phase `s` of the run (enemyGait.stepPhase): a step every π. */
export function runnerWalk(rig: Rig, s: number): void {
  const p = rig.pose;
  const rock = Math.sin(s);
  const hop = Math.abs(rock);
  // it bounds rather than waddles: the body leaves the ground between steps
  const t = p[PART.torso];
  t.rot = rock * 0.05;
  t.x = rock * 5;
  t.y = -hop * 18;
  // the foot it is coming off kicks up behind; the other stays down and takes the weight
  foot(rig, PART.footL, Math.max(0, rock));
  foot(rig, PART.footR, Math.max(0, -rock));
  // the arms pump against the legs, holding still against the body's lean
  p[PART.armL].rot = -rock * 0.05 - rock * 0.5;
  p[PART.armR].rot = -rock * 0.05 + rock * 0.5;
  // the head is half the figure: it lands after the body does
  const late = Math.sin(s - 0.5);
  p[PART.head].rot = -rock * 0.05 + late * 0.07;
  p[PART.head].y = -Math.abs(late) * 4;
}

/** One foot, `lift` 0-1 through its kick. */
function foot(rig: Rig, i: number, lift: number): void {
  const f = rig.pose[i];
  f.rot = -lift * 0.5;
  f.y = -lift * 26;
  f.x = lift * 6;
}
