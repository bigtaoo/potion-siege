// The flyer's rig and how it flies: the two wings beat together about the struts that hold them,
// and the shell slung under them answers a beat late.

import type { Rig, RigData } from './rig';
import data from './flyer.json';

export const FLYER_RIG = data as RigData;

/** The parts in the order flyer.json draws them. */
export const PART = { wingL: 0, wingR: 1, core: 2, body: 3 } as const;

/** Poses `rig` at phase `b` of the wingbeat (enemyGait.flyerBeat): a beat every 2π. */
export function flyerFlap(rig: Rig, b: number): void {
  const p = rig.pose;
  const beat = Math.sin(b);
  // both wings rise and fall together; the whole figure's bob is enemyPose's, not theirs
  p[PART.wingL].rot = beat * 0.3;
  p[PART.wingR].rot = -beat * 0.3;
  // the shell hangs off them and swings a beat behind
  const late = Math.sin(b - 0.7);
  p[PART.core].rot = late * 0.03;
  p[PART.core].y = late * 3;
}
