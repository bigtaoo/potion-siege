// What the steam tank shows over its rig as it goes (tank.ts poses the parts): bolts on its road
// wheels and seams on the faces of its tracks that turn and run with the ground it covers (and
// with the lunge of its blows and the knock of a hit), steam puffing from its stacks as their caps chug, its eyes and
// lamps glowing (hotter at the wall), and the blast from its barrel as each shot lands. Sprites put
// into the enemies' layer right over its parts, so nearer enemies still cover all of it.

import { type Sprite, Texture } from 'pixi.js';
import type { Enemy } from '../../sim/types';
import type { SpriteLayer } from '../art';
import type { Body, Rig } from './rig';
import { PART, tankKick } from './tank';

/** A road wheel on the tank's right side, in art pixels: the middle of its hub, the ring its bolts
 *  turn round (squeezed across, the wheel being seen at a slant), the wheel's own radius it rolls
 *  on, and how big a bolt is. */
interface Wheel {
  x: number;
  y: number;
  rx: number;
  ry: number;
  roll: number;
  bolt: number;
}
export const WHEELS: readonly Wheel[] = [
  { x: 376, y: 338, rx: 15, ry: 40, roll: 60, bolt: 11 },
  { x: 441, y: 342, rx: 9, ry: 30, roll: 48, bolt: 8 },
  { x: 478, y: 342, rx: 9.5, ry: 30, roll: 46, bolt: 8 },
];
export const BOLTS = 6;

/** The front face of a track, where it comes round toward the viewer: its links run down it. */
export const TRACKS = [
  { x0: 15, x1: 95, y0: 272, y1: 350 },
  { x0: 268, x1: 350, y0: 258, y1: 318 },
] as const;
/** Art pixels from one link to the next. */
export const PITCH = 12;

/** The top of each stack, on the part that chugs it, and the turn of the clock its cap is highest
 *  at (tank.ts: sin(6t) for the left, cos(6t) for the right). */
const STACKS = [
  { part: PART.stackL, x: 222, y: 52, at: Math.PI / 2 },
  { part: PART.stackR, x: 360, y: 20, at: 0 },
] as const;
/** How many chugs of its cap a puff of steam lasts, one puff a chug. */
export const PUFFS = 4;

/** The muzzle, its two red eyes on the turret's face, the two on its dome, its lamps behind. */
const MUZZLE = { x: 72, y: 156 };
export const EYES = [
  { x: 163, y: 212, d: 30 },
  { x: 201, y: 203, d: 30 },
  { x: 246, y: 109, d: 20 },
  { x: 263, y: 105, d: 20 },
  { x: 377, y: 182, d: 18 },
  { x: 394, y: 191, d: 18 },
] as const;

const BOLT = 0x1d150f;
const BOLT_SHINE = 0xe2a24a;
const SEAM = 0x0d0a09;
const GLOW = 0xff6a2a;
const FLASH = 0xffe08a;
const SMOKE = 0x6f6a64;
const CORE = 0xfffbe8;

/** How a disc fades at its edge: not at all (a bolt), softly from its middle (a glow), or held
 *  firm most of the way out (a puff of smoke). The stops of its fall from white. */
const EDGES = {
  hard: [] as [number, number][],
  glow: [[0, 1], [0.55, 0.6], [1, 0]] as [number, number][],
  puff: [[0, 1], [0.6, 0.9], [1, 0]] as [number, number][],
};
type Edge = keyof typeof EDGES;
const discs = new Map<Edge, Texture>();

/** A white disc with the edge `edge`. Made on first use; the plain white texture where there is
 *  no canvas to draw one on (the tests). */
function disc(edge: Edge): Texture {
  const had = discs.get(edge);
  if (had) return had;
  const size = 64;
  const c = typeof document === 'undefined' ? undefined : document.createElement('canvas');
  if (c) c.width = c.height = size;
  const ctx = c?.getContext('2d');
  let tex: Texture = Texture.WHITE;
  if (c && ctx) {
    const r = size / 2;
    const stops = EDGES[edge];
    if (stops.length) {
      const g = ctx.createRadialGradient(r, r, 0, r, r, r);
      for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
      ctx.fillStyle = g;
    } else ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(r, r, r - 1, 0, Math.PI * 2);
    ctx.fill();
    tex = Texture.from(c);
  }
  discs.set(edge, tex);
  return tex;
}

/** `a` tinted by `b`, as a sprite of colour `a` drawn with tint `b` would show. */
export function mul(a: number, b: number): number {
  if (b === 0xffffff) return a;
  const ch = (sh: number): number => Math.round((((a >> sh) & 255) * ((b >> sh) & 255)) / 255) << sh;
  return ch(16) | ch(8) | ch(0);
}

/** A disc `d` across, centred on (x, y), squashed with the body it sits on (`body`'s sx and sy;
 *  none when there is none, as for steam that has left the stack). */
function dot(layer: SpriteLayer, tex: Texture, x: number, y: number, d: number, tint: number, alpha: number, body?: Body): Sprite | undefined {
  if (alpha <= 0.01 || d <= 0) return undefined;
  const s = layer.put(tex, x, y, d);
  s.anchor.set(0.5, 0.5);
  s.scale.set((d * (body?.sx ?? 1)) / tex.width, (d * (body?.sy ?? 1)) / tex.height);
  s.tint = tint;
  s.alpha = alpha;
  return s;
}

const AT = { x: 0, y: 0 };

/** Draws what the tank `e` shows over its rig `rig`, drawn standing as `body` at battle time `t`
 *  (the rig posed and laid out for it), with its look's `tint`, `fwd` world units on from where it
 *  is (the lunge of a blow, the knock back of a hit: what enemyPose has moved its body by). */
export function tankDress(layer: SpriteLayer, rig: Rig, body: Body, e: Enemy, t: number, tint = 0xffffff, fwd = 0): void {
  const kp = body.h / rig.height;
  // the ground it has covered, as drawn, in art pixels
  const run = (e.y + fwd) / kp;
  wheels(layer, rig, body, run, kp, tint);
  tracks(layer, rig, body, run, kp, tint);
  if (e.freezeTime > 0) return;
  eyes(layer, rig, body, t, e.atWall, kp, tint);
  steam(layer, rig, body, t, e.atWall, kp, tint);
  blast(layer, rig, body, tankKick(e, t), kp, tint);
}

/** How far a wheel of radius `roll` has turned, in radians, after running `run` art pixels: forward
 *  over the top (the way its gun points) as the tank comes on. */
export function wheelTurn(run: number, roll: number): number {
  return -run / roll;
}

/** Each wheel's bolts, turned as far as it has rolled. */
function wheels(layer: SpriteLayer, rig: Rig, body: Body, run: number, kp: number, tint: number): void {
  const tex = disc('hard');
  const dark = mul(BOLT, tint);
  const shine = mul(BOLT_SHINE, tint);
  for (const w of WHEELS) {
    const turn = wheelTurn(run, w.roll);
    for (let k = 0; k < BOLTS; k++) {
      const a = turn + (k * 2 * Math.PI) / BOLTS;
      rig.spot(PART.hull, w.x + w.rx * Math.cos(a), w.y + w.ry * Math.sin(a), body, AT);
      const d = w.bolt * kp;
      dot(layer, tex, AT.x, AT.y, d, dark, 1, body);
      dot(layer, tex, AT.x - d * 0.15 * body.sx, AT.y - d * 0.15 * body.sy, d * 0.5, shine, 1, body);
    }
  }
}

/** Where the first seam on a track face sits below its top, in art pixels, after running `run`. */
export function seamOffset(run: number): number {
  return ((run % PITCH) + PITCH) % PITCH;
}

/** The seams between the links on each track's front face, running down it as the tank comes on,
 *  faint where the face curves away at its top and bottom. */
function tracks(layer: SpriteLayer, rig: Rig, body: Body, run: number, kp: number, tint: number): void {
  const seam = mul(SEAM, tint);
  const off = seamOffset(run);
  const rot = body.rot + rig.turn(PART.hull);
  for (const f of TRACKS) {
    const span = f.y1 - f.y0;
    for (let y = f.y0 + off; y < f.y1; y += PITCH) {
      const alpha = 0.75 * Math.sin((Math.PI * (y - f.y0)) / span);
      if (alpha <= 0.01) continue;
      rig.spot(PART.hull, (f.x0 + f.x1) / 2, y, body, AT);
      const s = layer.put(Texture.WHITE, AT.x, AT.y, 4 * kp * body.sy);
      s.anchor.set(0.5, 0.5);
      s.scale.x = ((f.x1 - f.x0) * kp * body.sx) / Texture.WHITE.width;
      s.rotation = rot;
      s.tint = seam;
      s.alpha = alpha;
    }
  }
}

/** A glow over each eye and lamp, breathing slowly, and quick and hot while it beats on the wall. */
function eyes(layer: SpriteLayer, rig: Rig, body: Body, t: number, angry: boolean, kp: number, tint: number): void {
  const tex = disc('glow');
  const glow = mul(GLOW, tint);
  EYES.forEach((eye, i) => {
    const beat = Math.sin(t * (angry ? 9 : 3.2) + i * 0.7);
    rig.spot(PART.turret, eye.x, eye.y, body, AT);
    dot(layer, tex, AT.x, AT.y, eye.d * kp * (1 + 0.15 * beat), glow, (angry ? 0.5 : 0.3) + (angry ? 0.25 : 0.15) * beat, body);
  });
}

/** How far along its life (0 new, 1 gone) each of a stack's puffs is at battle time `t`, for the
 *  stack whose cap is highest at `at`: the youngest first. */
export function puffAges(t: number, at: number): number[] {
  const u = (t * 6 - at) / Math.PI;
  const young = u - Math.floor(u);
  return Array.from({ length: PUFFS }, (_, j) => (young + j) / PUFFS);
}

/** The steam from each stack: a puff each time its cap chugs, rising, drifting back, swelling and
 *  thinning out over PUFFS chugs; thicker while it strains at the wall. */
function steam(layer: SpriteLayer, rig: Rig, body: Body, t: number, strain: boolean, kp: number, tint: number): void {
  const tex = disc('puff');
  const big = strain ? 1.3 : 1;
  for (const st of STACKS) {
    rig.spot(st.part, st.x, st.y, body, AT);
    const x0 = AT.x;
    const y0 = AT.y;
    // the oldest first, so each new puff comes out over the last
    for (const k of puffAges(t, st.at).reverse()) {
      const alpha = Math.min(1, k / 0.05) * (1 - k) ** 1.1 * 0.9;
      const x = x0 + (k * 40 + Math.sin(k * 5 + st.at * 3) * 6) * kp;
      const y = y0 - (8 + k * 170) * kp;
      // sooty as it leaves the stack, paler as it spreads
      const g = Math.round(78 + 100 * k);
      dot(layer, tex, x, y, (36 + 100 * k) * big * kp, mul((g << 16) | (g << 8) | (g - 8), tint), alpha);
    }
  }
}

/** The blast at the muzzle as a shot lands (`kick` 1, fading to 0 by the next): a hot flash, then
 *  smoke blown forward that rises and thins. */
function blast(layer: SpriteLayer, rig: Rig, body: Body, kick: number, kp: number, tint: number): void {
  if (kick <= 0) return;
  const tex = disc('glow');
  const smoke = disc('puff');
  // how far the blast has got: 0 as the shot lands, toward 1 by the next
  const k = 1 - Math.sqrt(kick);
  rig.spot(PART.turret, MUZZLE.x, MUZZLE.y, body, AT);
  // the smoke under the flash, blown out of the barrel and rising as it thins
  for (let j = 2; j >= 0; j--) {
    const x = AT.x - (14 + j * 22) * k * kp;
    const y = AT.y + (8 - j * 6) * k * kp - k * k * 40 * kp;
    dot(layer, smoke, x, y, (40 + 90 * k) * (1 - j * 0.18) * kp, mul(SMOKE, tint), kick * 0.8);
  }
  if (k < 0.3) {
    const f = 1 - k / 0.3;
    dot(layer, tex, AT.x - 10 * kp, AT.y, (110 + 90 * k) * kp, mul(FLASH, tint), f, body);
    dot(layer, tex, AT.x, AT.y, (50 + 30 * k) * kp, mul(CORE, tint), f, body);
  }
}
