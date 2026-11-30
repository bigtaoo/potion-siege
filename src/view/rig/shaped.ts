// The eyes and mouth a rig copies over its art (rig.ts), cut to their own shape. A copy taken as
// its whole box would carry whatever else the box caught, a cheek's blush or a highlight on the
// glass, and slid or swollen it would draw that a few pixels off with a hard edge where the box
// ends. Cut to its ink grown by its room (tools/rig_parts.py) it still hides the original ink
// under it, while the art around stays where it was drawn.

import { CanvasSource, Rectangle, Texture } from 'pixi.js';

/** A part's pixels as [row, from, to) runs, in the art pixels of its box. */
export type Runs = readonly (readonly [row: number, from: number, to: number])[];

/** One part to cut: its rectangle in `base`'s source, its shape, and where its box sits in that
 *  rectangle (the rim pad of a baked look), at `k` texture pixels to an art pixel. */
export interface ShapedPart {
  frame: Rectangle;
  runs: Runs;
  k: number;
  padX: number;
  padY: number;
}

/** A gap between parts on the shared canvas, so one never filters into the next. */
const GAP = 2;

/** Every one of `parts` cut out of `base` onto one canvas, so they cost a single texture: a
 *  texture per part, standing where the plain rectangle of `base` would. Undefined where it
 *  cannot be drawn (no canvas, or a source a canvas cannot read): the parts are then copied whole. */
export function shapedParts(base: Texture, parts: readonly ShapedPart[]): Texture[] | undefined {
  if (parts.length === 0 || typeof document === 'undefined') return undefined;
  const res = base.source.resolution || 1;
  const c = document.createElement('canvas');
  c.width = parts.reduce((w, p) => w + Math.ceil(p.frame.width * res) + GAP, 0);
  c.height = Math.ceil(Math.max(...parts.map((p) => p.frame.height * res)));
  const ctx = c.getContext('2d');
  if (!ctx) return undefined;
  const at: number[] = [];
  let x = 0;
  try {
    for (const p of parts) {
      const f = p.frame;
      const s = p.k * res;
      ctx.save();
      ctx.beginPath();
      for (const [row, from, to] of p.runs) ctx.rect(x + p.padX * res + from * s, p.padY * res + row * s, (to - from) * s, s);
      ctx.clip();
      ctx.drawImage(base.source.resource as CanvasImageSource, f.x * res, f.y * res, f.width * res, f.height * res, x, 0, f.width * res, f.height * res);
      ctx.restore();
      at.push(x);
      x += Math.ceil(f.width * res) + GAP;
    }
  } catch (err) {
    console.warn('rig: could not cut the eyes to shape, copying them whole', err);
    return undefined;
  }
  const source = new CanvasSource({ resource: c, resolution: res, scaleMode: base.source.scaleMode });
  return parts.map((p, i) => new Texture({ source, frame: new Rectangle(at[i] / res, 0, p.frame.width, p.frame.height) }));
}
