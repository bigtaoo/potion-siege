// The anvil's rig: enemyPose still sends it leaping as one piece, but its head bounces on the
// spring under it, its arms swing their hammers from the shoulder as it goes, and before each leap
// or slam it sinks onto the spring with both hammers raised, bringing them down as it comes off it.
// Each arm is cut where it leaves the head, thin there, so it turns without opening a gap; the
// hand and hammer past the horn's underside ride it as a part of their own.

import type { Rig, RigData } from './rig';
import data from './anvil.json';

export const ANVIL_RIG = data as RigData;

/** The parts in the order anvil.json draws them. */
export const PART = { hammerL: 0, armL: 1, hammerR: 2, armR: 3, spring: 4, base: 5, hornL: 6, hornLb: 7, hornR: 8, hornRb: 9, head: 10 } as const;

/** Poses `rig` at phase `s` of its hop (enemyGait.stepPhase), `crouch` 0-1 down on its spring before
 *  a leap or slam and `air` 0-1 up off it after (enemyGait.anvilSpring). */
export function anvilSwing(rig: Rig, s: number, crouch: number, air: number): void {
  const p = rig.pose;
  // the head bobs on the spring, sinks into it on the crouch and stretches it in the air
  const sink = Math.sin(s * 3) * 3 + crouch * 28 - air * 10;
  p[PART.spring].y = sink / 2;
  p[PART.head].y = sink / 2;
  // the arms swing against each other, raise the hammers for the blow and bring them down with it
  const swing = Math.sin(s * 1.5) * 0.08;
  const raise = crouch * 0.3 - air * 0.2;
  p[PART.hammerL].rot = swing + raise;
  p[PART.hammerR].rot = swing - raise;
}
