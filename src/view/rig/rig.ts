// A cutout rig: one piece of character art cut into parts that turn about their joints, so a
// walker swings its legs and arms instead of being slid and squashed whole (enemyGait).
//
// The parts are rectangles of the art itself (art/rigs/<name>.json, cut by tools/rig_parts.py),
// taken straight out of whatever texture the battle has already baked for that enemy (its rim and
// the chapter's metal, see enemyLooks.ts). So a rig costs no new file, no new texture memory and
// no change to the bake, and at rest it draws the art back pixel for pixel. Only the eyes and
// mouth a potion copies over its bulb, and a part that carries strips of the art beside it (the
// grunt's shoulders on its torso), are cut to their shape on a small canvas of their own
// (shaped.ts).

import { Rectangle, Texture, type TextureSource } from 'pixi.js';
import type { SpriteLayer } from '../art';
import { type Runs, type ShapedPart, shapedParts } from './shaped';

/** One part of the art: where it is, the joint it turns about, and where that joint rests from
 *  its parent's. All in the art's own pixels. */
export interface RigPartData {
  name: string;
  frame: [x: number, y: number, w: number, h: number];
  pivot: [x: number, y: number];
  at: [x: number, y: number];
  parent: string | null;
  /** For a part copied over its parent rather than cut out of it (an eye, a mouth: see
   *  tools/rig_parts.py), how far its ink sits from each edge of its box (left, top, right,
   *  bottom), in art pixels. A slide one way uncovers the opposite edge, so a slide right is
   *  bounded by the left room, a slide down by the top one. */
  room?: [left: number, top: number, right: number, bottom: number];
  /** The pixels of its box a part draws (shaped.ts): for an eye or a mouth its ink grown by its
   *  room, for a part with strips riding it those boxes. */
  shape?: Runs;
}

/** A whole rig, its parts in drawing order, back to front. */
export interface RigData {
  art: string;
  size: [w: number, h: number];
  /** Where the figure stands in the art: the point the parts hang from. */
  feet: [x: number, y: number];
  parts: RigPartData[];
}

/** How a clip holds one part: turned `rot` radians about its joint, `x`,`y` art pixels off rest,
 *  and swollen `sx`, `sy` times along its own axes about its joint (only that part: what hangs
 *  from it keeps its size). A clip that never swells a part leaves them out. */
export interface Bone {
  rot: number;
  x: number;
  y: number;
  sx?: number;
  sy?: number;
}

const NO_ROOM: [number, number, number, number] = [0, 0, 0, 0];

/** Where the whole figure stands: feet at `x`,`y` in design units, `h` tall, leaning `rot`,
 *  squashed by `sx` and `sy`. */
export interface Body {
  x: number;
  y: number;
  h: number;
  rot: number;
  sx: number;
  sy: number;
}

/** Whether `data` has a part for each of `names`: what a clip that poses by name needs of it,
 *  checked before a rig is cut so a cut that does not fit is simply not used. */
export function rigHas(data: RigData, names: readonly string[]): boolean {
  return names.every((n) => data.parts.some((p) => p.name === n));
}

/** Whether `data` holds each of `at`'s parts at the index it is posed by, and nothing else: what
 *  a clip that poses by index (grunt.ts) needs of it. */
export function rigFits(data: RigData, at: Record<string, number>): boolean {
  const named = Object.entries(at);
  return named.length === data.parts.length && named.every(([name, i]) => data.parts[i]?.name === name);
}

/** The art cut up and ready to draw, for one baked texture. */
export class Rig {
  /** The parts in drawing order; a clip poses them by index (see `index`). */
  readonly pose: Bone[];
  private readonly tex: Texture[] = [];
  private readonly anchorX: number[] = [];
  private readonly anchorY: number[] = [];
  private readonly atX: number[] = [];
  private readonly atY: number[] = [];
  /** Each joint at rest, in art pixels from the figure's feet: what `carry` measures against. */
  private readonly restX: number[] = [];
  private readonly restY: number[] = [];
  private readonly up: number[] = [];
  /** Parents before their children, so a part's joint is placed before what hangs from it. */
  private readonly chain: number[] = [];
  private readonly wx: number[];
  private readonly wy: number[];
  private readonly wr: number[];
  private readonly names: string[];
  private readonly rooms: [number, number, number, number][];
  /** The art's size in its own pixels: what a figure `h` tall is scaled from, and what a point
   *  given as a fraction of the art is measured against. */
  readonly width: number;
  readonly height: number;
  /** Texture pixels to an art pixel: the parts are cut at this scale, the joints are not. */
  private readonly k: number;
  private readonly feetX: number;
  private readonly feetY: number;

  /** The source of the texture it was cut from. */
  private readonly from: TextureSource;

  constructor(data: RigData, base: Texture) {
    this.from = base.source;
    const k = (this.k = base.orig.width / data.size[0]);
    // where the art starts in the source, and how far its rim spills past its own edges: a baked
    // look (enemyLooks) sits in a padded canvas, raw art has no pad at all
    const artX = base.frame.x - (base.trim?.x ?? 0);
    const artY = base.frame.y - (base.trim?.y ?? 0);
    const padX = Math.max(0, -(base.trim?.x ?? 0));
    const padY = Math.max(0, -(base.trim?.y ?? 0));
    this.width = data.size[0];
    this.height = data.size[1];
    this.feetX = data.feet[0];
    this.feetY = data.feet[1];
    this.names = data.parts.map((p) => p.name);
    this.rooms = data.parts.map((p) => p.room ?? NO_ROOM);
    this.pose = data.parts.map(() => ({ rot: 0, x: 0, y: 0 }));
    for (const p of data.parts) {
      // the part's rectangle in the texture, one rim wider all round (the art sits padX, padY
      // into a baked texture, and its rim spills that far out of the figure's own edges)
      const [fx, fy, fw, fh] = p.frame;
      const frame = new Rectangle(artX + fx * k - padX, artY + fy * k - padY, fw * k + padX * 2, fh * k + padY * 2);
      this.tex.push(new Texture({ source: base.source, frame }));
      this.anchorX.push((p.pivot[0] * k + padX) / frame.width);
      this.anchorY.push((p.pivot[1] * k + padY) / frame.height);
      this.atX.push(p.at[0]);
      this.atY.push(p.at[1]);
      this.up.push(p.parent ? this.names.indexOf(p.parent) : -1);
    }
    this.shapeOver(data, base, k, padX, padY);
    const n = data.parts.length;
    this.wx = new Array(n).fill(0);
    this.wy = new Array(n).fill(0);
    this.wr = new Array(n).fill(0);
    const done = new Set<number>();
    while (this.chain.length < n) {
      const had = this.chain.length;
      for (let i = 0; i < n; i++) {
        if (!done.has(i) && (this.up[i] < 0 || done.has(this.up[i]))) {
          this.chain.push(i);
          done.add(i);
        }
      }
      // a whole pass placed nothing: some parts hang off one another in a ring, and waiting for
      // their parents would spin here for ever
      if (this.chain.length === had) throw new Error(`rig ${data.art}: parts hang off one another in a ring`);
    }
    this.restX.length = this.restY.length = n;
    for (const i of this.chain) {
      const u = this.up[i];
      this.restX[i] = (u < 0 ? 0 : this.restX[u]) + this.atX[i];
      this.restY[i] = (u < 0 ? 0 : this.restY[u]) + this.atY[i];
    }
  }

  /** The part called `name`, to pose it; -1 when the rig has no such part. */
  index(name: string): number {
    return this.names.indexOf(name);
  }

  /** The part called `name`, for a clip that cannot do without it: it says so rather than posing
   *  `pose[-1]` or carrying a point to NaN. Callers that pick a rig (rigs.ts, bottle.ts) check
   *  the names they pose up front, so this only ever fires on rig data that does not fit. */
  need(name: string): number {
    const i = this.names.indexOf(name);
    if (i < 0) throw new Error(`rig has no part called ${name}`);
    return i;
  }

  /** Frees the canvas its shaped parts were cut onto (shaped.ts); the rest share the texture it
   *  was cut from, which goes with whoever owns that. Undrawable after. */
  destroy(): void {
    const own = new Set(this.tex.map((t) => t.source).filter((src) => src !== this.from));
    for (const src of own) src.destroy();
  }

  /** Swaps the plain rectangle of each part that has a shape for one cut to it (shaped.ts),
   *  keeping the rectangle where it cannot be cut. */
  private shapeOver(data: RigData, base: Texture, k: number, padX: number, padY: number): void {
    const at = data.parts.flatMap((p, i) => (p.shape ? [i] : []));
    const parts: ShapedPart[] = at.map((i) => ({ frame: this.tex[i].frame, runs: data.parts[i].shape as Runs, k, padX, padY }));
    const cut = shapedParts(base, parts);
    if (cut) at.forEach((i, n) => (this.tex[i] = cut[n]));
  }

  /** How far part `i`'s ink sits from each edge of its box (left, top, right, bottom), which
   *  bounds a slide the other way: nothing for a part cut out of the art. */
  room(i: number): readonly [number, number, number, number] {
    return this.rooms[i];
  }

  /** Poses part `i` so its joint stands where it rests, `lift` art pixels higher, and it lies
   *  turned `turn` from how it was drawn, whatever its parent's pose has done: a foot planted on
   *  the ground (or lifted off it) while the body above it rises, shifts and leans. Pose the
   *  parent first; this lays out only the parent and what it hangs from, to find where it went. */
  plant(i: number, lift: number, turn: number): void {
    const u = this.up[i];
    if (u >= 0) this.place(u);
    const pr = u < 0 ? 0 : this.wr[u];
    const dx = this.restX[i] - (u < 0 ? 0 : this.wx[u]);
    const dy = this.restY[i] - lift - (u < 0 ? 0 : this.wy[u]);
    const c = Math.cos(pr);
    const s = Math.sin(pr);
    const b = this.pose[i];
    b.x = dx * c + dy * s - this.atX[i];
    b.y = dy * c - dx * s - this.atY[i];
    b.rot = turn - pr;
  }

  /** How much the art in one piece is stretched upright so its top keeps with part `i` as posed:
   *  1 at rest, less as the part sinks toward the feet (relative to the root), more as it rises.
   *  What the stand-ins for a figure whose bulk is not its root (the anvil's head on its spring)
   *  squash by, so the flash of a hit still covers it. Lays the pose out. */
  sag(i: number): number {
    this.lay();
    const root = this.chain[0];
    const sunk = this.wy[i] - this.restY[i] - (this.wy[root] - this.restY[root]);
    return 1 - sunk / this.feetY;
  }

  /** Back to the art as it was drawn. */
  rest(): void {
    for (const b of this.pose) {
      b.rot = 0;
      b.x = 0;
      b.y = 0;
      b.sx = b.sy = undefined;
    }
  }

  /** Where part `i` has carried the art point (`ax`, `ay`), written into `out` as art pixels from
   *  the figure's feet. Reads the pose the last `lay` (or `draw`, which lays it) worked out: what
   *  rides a part, like the mark over a potion's neck, hangs off this. */
  carry(i: number, ax: number, ay: number, out: { x: number; y: number }): void {
    // a swollen part carries its points out from its joint with it
    const dx = (ax - this.feetX - this.restX[i]) * (this.pose[i].sx ?? 1);
    const dy = (ay - this.feetY - this.restY[i]) * (this.pose[i].sy ?? 1);
    const c = Math.cos(this.wr[i]);
    const s = Math.sin(this.wr[i]);
    out.x = this.wx[i] + dx * c - dy * s;
    out.y = this.wy[i] + dx * s + dy * c;
  }

  /** Where part `i` has carried the art point (`ax`, `ay`) on the screen, for the figure standing
   *  as `body` the way `draw` puts it there: what is drawn over a posed figure (the bolts on the
   *  tank's wheels, the steam from its stacks) hangs off this. Reads the last `lay` or `draw`. */
  spot(i: number, ax: number, ay: number, body: Body, out: { x: number; y: number }): void {
    this.carry(i, ax, ay, out);
    const kp = body.h / this.height;
    const px = out.x * kp * body.sx;
    const py = out.y * kp * body.sy;
    const c = Math.cos(body.rot);
    const s = Math.sin(body.rot);
    out.x = body.x + px * c - py * s;
    out.y = body.y + px * s + py * c;
  }

  /** How far part `i` has turned from how it was drawn, as last laid out. */
  turn(i: number): number {
    return this.wr[i];
  }

  /** Works out where each part stands for the pose as it is now: what `carry` and `draw` read. */
  lay(): void {
    for (const i of this.chain) this.set(i);
  }

  /** Lays out part `i` and every part it hangs from, root first, and nothing else. */
  private place(i: number): void {
    const u = this.up[i];
    if (u >= 0) this.place(u);
    this.set(i);
  }

  /** Where part `i` stands, from its parent as last laid out. */
  private set(i: number): void {
    const b = this.pose[i];
    const u = this.up[i];
    const pr = u < 0 ? 0 : this.wr[u];
    const c = Math.cos(pr);
    const s = Math.sin(pr);
    const dx = this.atX[i] + b.x;
    const dy = this.atY[i] + b.y;
    this.wx[i] = (u < 0 ? 0 : this.wx[u]) + dx * c - dy * s;
    this.wy[i] = (u < 0 ? 0 : this.wy[u]) + dx * s + dy * c;
    this.wr[i] = pr + b.rot;
  }

  /** How the art in one piece stands to ride the root part as it is posed: where the root has
   *  carried the figure's feet (art pixels from them) and how far it has turned it. What stands
   *  in for the figure where it is not drawn in parts (fading in, the flash of a hit, its wreck),
   *  so that follows the body as it rises and rocks, if not each limb. Lays the pose out. */
  ride(out: { x: number; y: number; rot: number }): void {
    this.lay();
    const root = this.chain[0];
    this.carry(root, this.feetX, this.feetY, out);
    out.rot = this.wr[root];
  }

  /** Draws the posed figure into `layer`. The figure is squashed (`sx` against `sy`) as a whole,
   *  in the body's own frame, so a part turned on its joint is skewed to keep with it: its sprite
   *  turned and stretched along the squashed axes, not along its own. */
  draw(layer: SpriteLayer, body: Body, alpha = 1, tint = 0xffffff): void {
    this.lay();
    // joints are in art pixels, the cut parts in texture pixels
    const kp = body.h / this.height;
    const kx = kp * body.sx;
    const ky = kp * body.sy;
    const c = Math.cos(body.rot);
    const s = Math.sin(body.rot);
    for (let i = 0; i < this.tex.length; i++) {
      const px = this.wx[i] * kx;
      const py = this.wy[i] * ky;
      const sp = layer.put(this.tex[i], body.x + px * c - py * s, body.y + px * s + py * c, 0);
      sp.anchor.set(this.anchorX[i], this.anchorY[i]);
      // the part's two axes, turned by its joints and then squashed: where they point, how long
      const wc = Math.cos(this.wr[i]);
      const ws = Math.sin(this.wr[i]);
      const along = Math.atan2(ky * ws, kx * wc);
      const across = Math.atan2(kx * ws, ky * wc);
      const b = this.pose[i];
      sp.scale.set((Math.hypot(kx * wc, ky * ws) / this.k) * (b.sx ?? 1), (Math.hypot(kx * ws, ky * wc) / this.k) * (b.sy ?? 1));
      sp.rotation = body.rot + along;
      sp.skew.set(along - across, 0);
      sp.alpha = alpha;
      sp.tint = tint;
    }
  }
}
