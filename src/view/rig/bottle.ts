// How a living potion's bottle bends. The body art is cut into bulb, neck and lip (rig.ts), and
// the neck follows the bulb a beat late, so the bottle bends and whips instead of turning as one
// rigid picture: the sway rolls up it, a wind-up leaves the neck behind, and the throw snaps it
// through and settles it.

import type { Texture } from 'pixi.js';
import type { HeroKind } from '../../sim/types';
import FIRE from './potionFire.json';
import { Rig, type RigData, rigHas } from './rig';

/** The sway and breath rates the figure itself uses (potion.ts), so the bend keeps their beat. */
const SWAY = 1.7;
const BREATH = 3.2;
/** How far behind the body the neck is, in seconds. */
const LAG = 0.19;
/** The body's idle sway in radians, as potion.ts turns it. */
const ROLL = 0.04;

const RIGGED: Partial<Record<HeroKind, RigData>> = { fire: FIRE as RigData };

/** The parts bendBottle and markOn pose by name: a cut without them all is not used at all. */
const NEEDS = ['bulb', 'neck', 'lip'];

/** One rig per kind per texture: two kinds can be drawn with the same texture (a placeholder,
 *  or art that failed to load), and each wants its own cut of it. */
const made = new Map<HeroKind, WeakMap<Texture, Rig>>();

/** The rig for `kind` drawn with `tex`, or undefined for a kind whose bottle has none. */
export function bottleRig(kind: HeroKind, tex: Texture): Rig | undefined {
  const data = RIGGED[kind];
  if (!data || !rigHas(data, NEEDS)) return undefined;
  let byTex = made.get(kind);
  if (!byTex) made.set(kind, (byTex = new WeakMap()));
  let rig = byTex.get(tex);
  if (!rig) byTex.set(tex, (rig = new Rig(data, tex)));
  return rig;
}

/** What the bottle is doing this frame: `t` its own clock, `w` how far it is drawn back for the
 *  next throw, `r` how hard it is still recoiling from the last one. */
export interface Bend {
  t: number;
  w: number;
  r: number;
}

/** Poses `rig` for one frame of the bottle's bend. */
export function bendBottle(rig: Rig, b: Bend): void {
  const neck = rig.pose[rig.need('neck')];
  const lip = rig.pose[rig.need('lip')];
  // the lean the body has already left behind
  const late = (Math.sin((b.t - LAG) * SWAY) - Math.sin(b.t * SWAY)) * ROLL * 6;
  // drawn back the neck hangs forward of the lean; the throw drags it the other way, then it
  // overshoots once on the way back to rest
  const whip = b.w * 0.16 - b.r * 0.28 + b.r * (1 - b.r) * 0.45;
  const breath = Math.sin(b.t * BREATH);
  neck.rot = late + whip;
  neck.y = -breath * 1.4;
  lip.rot = late * 0.9 + whip * 0.6;
}

const carried = { x: 0, y: 0 };

/** Where the bent neck has carried the point the mark rises from (`neck`, as fractions of the
 *  art), in design units from a bottle `bh` tall standing `lift` above the figure's origin. */
export function markOn(rig: Rig, neck: [number, number], bh: number, lift: number): [number, number] {
  rig.carry(rig.need('lip'), neck[0] * rig.width, neck[1] * rig.height, carried);
  const kp = bh / rig.height;
  return [carried.x * kp, -lift + carried.y * kp];
}
