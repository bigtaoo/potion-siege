// How a living potion's bottle bends. The body art is cut into bulb, neck and lip (rig.ts), and
// the neck follows the bulb a beat late, so the bottle bends and whips instead of turning as one
// rigid picture: the sway rolls up it, a wind-up leaves the neck behind, and the throw snaps it
// through and settles it.

import type { Texture } from 'pixi.js';
import type { HeroKind } from '../../sim/types';
import ARCANE from './potionArcane.json';
import FIRE from './potionFire.json';
import ICE from './potionIce.json';
import LIGHTNING from './potionLightning.json';
import { laterCut } from './later';
import { Rig, type RigData, rigHas } from './rig';

/** The sway and breath rates the figure itself uses (potion.ts), so the bend keeps their beat. */
const SWAY = 1.7;
const BREATH = 3.2;
/** How far behind the body the neck is, in seconds. */
const LAG = 0.19;
/** The body's idle sway in radians, as potion.ts turns it. */
const ROLL = 0.04;

/** How a kind's bottle is cut, and how freely it bends. `bend` below 1 is for a bottle with no
 *  neck to speak of, cut through its own wide body (the arcane tube, the lightning jar): bent as
 *  far as a long-necked flask it would swing a shoulder out past the silhouette below it.
 *  `data` is undefined until it has come in: the bottles outside the starting lineup come after
 *  the first frame (later.ts), as their art does. */
interface Cut {
  data: () => RigData | undefined;
  bend?: number;
}

const RIGGED: Partial<Record<HeroKind, Cut>> = {
  // the bell jar has no neck: its dome bends a little under the knob
  amber: { data: () => laterCut('potionAmber'), bend: 0.6 },
  // the star's neck is short and wide, the heart's a thin stem: both bend less than a flask's
  comet: { data: () => laterCut('potionComet'), bend: 0.7 },
  charm: { data: () => laterCut('potionCharm'), bend: 0.6 },
  arcane: { data: () => ARCANE as RigData, bend: 0.7 },
  fire: { data: () => FIRE as RigData },
  ice: { data: () => ICE as RigData },
  light: { data: () => laterCut('potionLight') },
  lightning: { data: () => LIGHTNING as RigData, bend: 0.6 },
  metal: { data: () => laterCut('potionMetal') },
  poison: { data: () => laterCut('potionPoison') },
  // the clay jar's rim sits right on its belly, and the hourglass bends at its waist
  stone: { data: () => laterCut('potionStone'), bend: 0.6 },
  // the side neck rides the bulb: only the upright one bends
  tide: { data: () => laterCut('potionTide') },
  umbra: { data: () => laterCut('potionUmbra'), bend: 0.7 },
  vine: { data: () => laterCut('potionVine') },
  wind: { data: () => laterCut('potionWind') },
};

/** The parts bendBottle and markOn pose by name: a cut without them all is not used at all. */
const NEEDS = ['bulb', 'neck', 'lip'];

/** Whether each kind's cut holds all of NEEDS, checked once it has come in: the data never changes. */
const fits = new Map<HeroKind, boolean>();

/** `kind`'s cut, when it has come in and holds NEEDS. */
function fitting(kind: HeroKind, cut: Cut): RigData | undefined {
  const data = cut.data();
  if (!data) return undefined;
  let ok = fits.get(kind);
  if (ok === undefined) fits.set(kind, (ok = rigHas(data, NEEDS)));
  return ok ? data : undefined;
}

/** One rig per kind per texture: two kinds can be drawn with the same texture (a placeholder,
 *  or art that failed to load), and each wants its own cut of it. */
const made = new Map<HeroKind, WeakMap<Texture, Rig>>();
/** How freely each rig made above bends, for bendBottle: it is given the rig, not the kind. */
const freely = new WeakMap<Rig, number>();

/** The rig for `kind` drawn with `tex`, or undefined for a kind whose bottle has none (yet). */
export function bottleRig(kind: HeroKind, tex: Texture): Rig | undefined {
  const cut = RIGGED[kind];
  const data = cut && fitting(kind, cut);
  if (!cut || !data) return undefined;
  let byTex = made.get(kind);
  if (!byTex) made.set(kind, (byTex = new WeakMap()));
  let rig = byTex.get(tex);
  if (!rig) {
    byTex.set(tex, (rig = new Rig(data, tex)));
    freely.set(rig, cut.bend ?? 1);
  }
  return rig;
}

/** What the bottle is doing this frame: `t` its own clock, `w` how far it is drawn back for the
 *  next throw, `r` how hard it is still recoiling from the last one; `late` the lean its body has
 *  left its neck behind by, and `breath` where its breath is (-1 to 1), for a bottle with a
 *  temperament of its own (mood.ts): without them it sways and breathes as every bottle did. */
export interface Bend {
  t: number;
  w: number;
  r: number;
  late?: number;
  breath?: number;
}

/** Poses `rig` for one frame of the bottle's bend. */
export function bendBottle(rig: Rig, b: Bend): void {
  const neck = rig.pose[rig.need('neck')];
  const lip = rig.pose[rig.need('lip')];
  const k = freely.get(rig) ?? 1;
  // the lean the body has already left behind
  const late = b.late ?? (Math.sin((b.t - LAG) * SWAY) - Math.sin(b.t * SWAY)) * ROLL * 6;
  // drawn back the neck hangs forward of the lean; the throw drags it the other way, then it
  // overshoots once on the way back to rest
  const whip = b.w * 0.16 - b.r * 0.28 + b.r * (1 - b.r) * 0.45;
  const breath = b.breath ?? Math.sin(b.t * BREATH);
  neck.rot = (late + whip) * k;
  neck.y = -breath * 1.4;
  lip.rot = (late * 0.9 + whip * 0.6) * k;
}

const carried = { x: 0, y: 0 };

/** Where the bent neck has carried the point the mark rises from (`neck`, as fractions of the
 *  art), in design units from a bottle `bh` tall standing `lift` above the figure's origin. */
export function markOn(rig: Rig, neck: [number, number], bh: number, lift: number): [number, number] {
  rig.carry(rig.need('lip'), neck[0] * rig.width, neck[1] * rig.height, carried);
  const kp = bh / rig.height;
  return [carried.x * kp, -lift + carried.y * kp];
}
