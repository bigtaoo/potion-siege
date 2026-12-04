// Which enemies are drawn as a cutout rig, how each one moves, and the rig for the texture the
// battle has baked. A rig is cut out of its baked texture (see rig.ts), so there is one per art
// look (a boss's second state has art, and a cut, of its own) per texture: grey, each chapter's
// metal, and an elite's. They are few and small (a handful of sub-textures sharing the baked
// image), and they go when the look they came from does.

import type { Texture } from 'pixi.js';
import type { Enemy } from '../../sim/types';
import type { SpriteLayer } from '../art';
import type { ArtLook } from '../artLook';
import { anvilSpring, flyerBeat, standPhase, stepPhase, winderJolt } from '../enemyGait';
import { anvilSwing, PART as ANVIL } from './anvil';
import { bruteWalk, PART as BRUTE } from './brute';
import { PART as CLOCK, clockWalk } from './clock';
import { flyerFlap, PART as FLYER } from './flyer';
import { PART as GEAR_CORE, gearCorePatter } from './gearCore';
import { GRUNT_RIG, gruntWalk, PART as GRUNT } from './grunt';
import { laterCut } from './later';
import { type Body, Rig, type RigData, rigFits } from './rig';
import { runnerWalk, PART as RUNNER } from './runner';
import { PART as TANK, tankKick, tankRumble } from './tank';
import { tankDress } from './tankFx';
import { PART as TRIPOD, tripodPlanted, tripodWalk } from './tripod';
import { winderWind, PART as WINDER } from './winder';

/** How a look is rigged: how its art is cut, the parts its clip poses by the index it poses them
 *  by, the clip itself, and whether that clip carries the whole figure (`legs`) or only moves a
 *  part of one while enemyGait still steps the sprite (the flyer's wings, the winder's key).
 *  `second` for a boss's second look, drawn with its first look's art until its own comes in.
 *  `sags` names the part whose rise and fall the art in one piece squashes with (Rig.sag), for a
 *  figure whose bulk sits on a part that moves under its root: the anvil's head on its spring.
 *  `dress` draws over the rig as drawn what its parts alone cannot show (the tank's turning
 *  wheels, its steam, its glowing eyes and the blast of its gun: tankFx.ts).
 *  A cut that does not hold those parts in that order is not used at all. `cut` is undefined
 *  until it has come in: all but the grunt's come after the first frame (later.ts). */
interface Rigged {
  cut: () => RigData | undefined;
  at: Record<string, number>;
  walk: (rig: Rig, e: Enemy, t: number) => void;
  legs?: boolean;
  second?: boolean;
  sags?: number;
  dress?: (layer: SpriteLayer, rig: Rig, body: Body, e: Enemy, t: number, tint: number, fwd: number) => void;
}

const RIGGED: Partial<Record<ArtLook, Rigged>> = {
  grunt: { cut: () => GRUNT_RIG, at: GRUNT, walk: (r, e) => gruntWalk(r, standPhase(e)), legs: true },
  runner: { cut: () => laterCut('runner'), at: RUNNER, walk: (r, e) => runnerWalk(r, standPhase(e)), legs: true },
  brute: { cut: () => laterCut('brute'), at: BRUTE, walk: (r, e) => bruteWalk(r, standPhase(e)), legs: true },
  flyer: { cut: () => laterCut('flyer'), at: FLYER, walk: (r, e, t) => flyerFlap(r, flyerBeat(e, t)) },
  winder: { cut: () => laterCut('winder'), at: WINDER, walk: (r, e) => winderWind(r, stepPhase(e), winderJolt(e)) },
  boss: { cut: () => laterCut('tank'), at: TANK, walk: (r, e, t) => tankRumble(r, stepPhase(e), t, tankKick(e, t)), dress: tankDress },
  clock: { cut: () => laterCut('clock'), at: CLOCK, walk: (r, e) => clockWalk(r, standPhase(e)), legs: true },
  tripod: { cut: () => laterCut('tripod'), at: TRIPOD, walk: (r, e) => tripodWalk(r, tripodPhase(e)), legs: true },
  tripod_bare: { cut: () => laterCut('tripodBare'), at: TRIPOD, walk: (r, e) => tripodWalk(r, tripodPhase(e)), legs: true, second: true },
  anvil: { cut: () => laterCut('anvil'), at: ANVIL, walk: (r, e) => anvilWalk(r, e), sags: ANVIL.head },
  gear_core: { cut: () => laterCut('gearCore'), at: GEAR_CORE, walk: (r, e) => gearCorePatter(r, stepPhase(e)), second: true },
};

/** The tripod's stride, stopped with all three legs down at the wall. */
function tripodPhase(e: Enemy): number {
  const s = stepPhase(e);
  return e.atWall ? tripodPlanted(s) : s;
}

/** The anvil's hammers and spring, set by where it is in its leap or slam. */
function anvilWalk(rig: Rig, e: Enemy): void {
  const { crouch, air } = anvilSpring(e);
  anvilSwing(rig, stepPhase(e), crouch, air);
}

/** Whether each look's cut holds the parts its clip poses, in that order, checked once it has come
 *  in: the data never changes, and a cut that does not fit is not used at all. */
const fits = new Map<ArtLook, boolean>();

/** `look`'s cut, when it has come in and fits. */
function fitting(look: ArtLook, rigged: Rigged): RigData | undefined {
  const data = rigged.cut();
  if (!data) return undefined;
  let ok = fits.get(look);
  if (ok === undefined) fits.set(look, (ok = rigFits(data, rigged.at)));
  return ok ? data : undefined;
}

/** One rig per look per texture: two looks can be drawn with the same texture (the art as it
 *  comes, when a look cannot be baked), and each wants its own cut of it. */
const made = new Map<ArtLook, WeakMap<Texture, Rig>>();

/** Whether `tex` can be the art `rigged` was cut from. A boss's second look is drawn with its
 *  first look's art until its own has come in, and that is cut differently: told apart by shape. */
function cutFrom(rigged: Rigged, data: RigData, tex: Texture): boolean {
  if (!rigged.second) return true;
  const [w, h] = data.size;
  return Math.abs(tex.orig.width / tex.orig.height - w / h) < 0.02;
}

/** The rig for `look` drawn with `tex`, or undefined for a look that has none (yet), or a texture
 *  that is not its art. */
export function rigFor(look: ArtLook, tex: Texture): Rig | undefined {
  const rigged = RIGGED[look];
  const data = rigged && fitting(look, rigged);
  if (!rigged || !data || !cutFrom(rigged, data, tex)) return undefined;
  let byTex = made.get(look);
  if (!byTex) made.set(look, (byTex = new WeakMap()));
  let rig = byTex.get(tex);
  if (!rig) byTex.set(tex, (rig = new Rig(data, tex)));
  return rig;
}

/** Frees the rigs cut from `tex`, which is going (enemyLooks.ts lets a chapter's looks go). */
export function forgetRigs(tex: Texture): void {
  for (const byTex of made.values()) {
    byTex.get(tex)?.destroy();
    byTex.delete(tex);
  }
}

/** Poses `rig` for whatever `e` is doing this frame at battle time `t`. */
export function rigWalk(look: ArtLook, rig: Rig, e: Enemy, t: number): void {
  RIGGED[look]?.walk(rig, e, t);
}

/** Whether `look`'s rig walks on legs of its own, so enemyGait does not step its sprite as well. */
export function rigWalks(look: ArtLook): boolean {
  return RIGGED[look]?.legs === true;
}

/** How far the art in one piece squashes upright to keep with `look`'s rig as posed (Rig.sag): 1
 *  for a look whose bulk rides its root, as `ride` already carries it. */
export function rigSag(look: ArtLook, rig: Rig): number {
  const part = RIGGED[look]?.sags;
  return part === undefined ? 1 : rig.sag(part);
}

/** Draws over `look`'s rig, as just drawn standing as `body`, whatever its parts alone cannot show
 *  (RIGGED's `dress`), for `e` at battle time `t` with its look's `tint`, its body moved `fwd` world
 *  units on from where `e` is (a blow's lunge, a hit's knock back). */
export function rigDress(look: ArtLook, layer: SpriteLayer, rig: Rig, body: Body, e: Enemy, t: number, tint: number, fwd = 0): void {
  RIGGED[look]?.dress?.(layer, rig, body, e, t, tint, fwd);
}
