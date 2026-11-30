// Which enemies are drawn as a cutout rig, how each one moves, and the rig for the texture the
// battle has baked. A rig is cut out of its baked texture (see rig.ts), so there is one per kind
// per look: grey, each chapter's metal, and an elite's. They are few and small (a handful of
// sub-textures sharing the baked image), and they go when the look they came from does.

import type { Texture } from 'pixi.js';
import type { Enemy, EnemyKind } from '../../sim/types';
import { flyerBeat, standPhase, stepPhase, winderJolt } from '../enemyGait';
import { BRUTE_RIG, bruteWalk, PART as BRUTE } from './brute';
import { FLYER_RIG, flyerFlap, PART as FLYER } from './flyer';
import { GRUNT_RIG, gruntWalk, PART as GRUNT } from './grunt';
import { Rig, type RigData, rigFits } from './rig';
import { RUNNER_RIG, runnerWalk, PART as RUNNER } from './runner';
import { WINDER_RIG, winderWind, PART as WINDER } from './winder';

/** How a kind is rigged: how its art is cut, the parts its clip poses by the index it poses them
 *  by, the clip itself, and whether that clip carries the whole figure (`legs`) or only moves a
 *  part of one while enemyGait still steps the sprite (the flyer's wings, the winder's key).
 *  A cut that does not hold those parts in that order is not used at all. */
interface Rigged {
  data: RigData;
  at: Record<string, number>;
  walk: (rig: Rig, e: Enemy, t: number) => void;
  legs?: boolean;
}

const RIGGED: Partial<Record<EnemyKind, Rigged>> = {
  grunt: { data: GRUNT_RIG, at: GRUNT, walk: (r, e) => gruntWalk(r, standPhase(e)), legs: true },
  runner: { data: RUNNER_RIG, at: RUNNER, walk: (r, e) => runnerWalk(r, standPhase(e)), legs: true },
  brute: { data: BRUTE_RIG, at: BRUTE, walk: (r, e) => bruteWalk(r, standPhase(e)), legs: true },
  flyer: { data: FLYER_RIG, at: FLYER, walk: (r, e, t) => flyerFlap(r, flyerBeat(e, t)) },
  winder: { data: WINDER_RIG, at: WINDER, walk: (r, e) => winderWind(r, stepPhase(e), winderJolt(e)) },
};

/** The kinds whose cut holds the parts their clip poses, in that order, checked once: the data
 *  never changes, and a cut that does not fit is not used at all. */
const FITS = new Set(
  (Object.keys(RIGGED) as EnemyKind[]).filter((kind) => {
    const r = RIGGED[kind];
    return !!r && rigFits(r.data, r.at);
  }),
);

/** One rig per kind per texture: two kinds can be drawn with the same texture (the art as it
 *  comes, when a look cannot be baked), and each wants its own cut of it. */
const made = new Map<EnemyKind, WeakMap<Texture, Rig>>();

/** The rig for `kind` drawn with `tex`, or undefined for a kind that has none. */
export function rigFor(kind: EnemyKind, tex: Texture): Rig | undefined {
  const rigged = RIGGED[kind];
  if (!rigged || !FITS.has(kind)) return undefined;
  let byTex = made.get(kind);
  if (!byTex) made.set(kind, (byTex = new WeakMap()));
  let rig = byTex.get(tex);
  if (!rig) byTex.set(tex, (rig = new Rig(rigged.data, tex)));
  return rig;
}

/** Poses `rig` for whatever `e` is doing this frame at battle time `t`. */
export function rigWalk(kind: EnemyKind, rig: Rig, e: Enemy, t: number): void {
  RIGGED[kind]?.walk(rig, e, t);
}

/** Whether `kind`'s rig walks on legs of its own, so enemyGait does not step its sprite as well. */
export function rigWalks(kind: EnemyKind): boolean {
  return RIGGED[kind]?.legs === true;
}
