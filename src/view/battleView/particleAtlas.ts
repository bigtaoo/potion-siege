// The battle's particles baked once onto one small canvas: a spark, a glint, a puff of smoke, the
// clockwork's parts (a steel gear, a brass gear, a screw, a spring), a glass shard, an ember and a
// chip of stone. Each is a frame of the one texture, so every particle in the field goes into one
// ParticleContainer (fxParticles.ts) and draws in one batch, nothing tessellated a frame. Drawn in
// the sticker style of the rest: flat fills with the palette's line round them. The ember, the
// chip and the smoke are pale, to be tinted to the effect's colour.

import { Rectangle, Texture } from 'pixi.js';
import { bakeCanvas } from '../bakeCanvas';
import { P } from '../kit/palette';
import { CanvasPen, type Pen } from './decalPen';

export type Bit = 'spark' | 'glint' | 'smoke' | 'gear' | 'brass' | 'screw' | 'spring' | 'shard' | 'ember' | 'chip';

/** The frames in the order they lie on the canvas, left to right, then the next row. */
export const BITS: readonly Bit[] = ['spark', 'glint', 'smoke', 'gear', 'brass', 'screw', 'spring', 'shard', 'ember', 'chip'];

/** Each frame's square, in pixels: twice what it is drawn at most often, so it stays sharp grown. */
export const CELL = 128;
const COLS = 5;

const INK = P.line;
const STEEL = 0x9aa6b8;
const BRASS = 0xc9a24a;

/** A star of `n` points out to `r`, its valleys at `r * inner`, turned by `turn`. */
function starPts(x: number, y: number, r: number, inner: number, n: number, turn = 0): number[] {
  const out: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / n;
    const d = i % 2 ? r * inner : r;
    out.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  return out;
}

/** A gear of eight square teeth, its hole dark. */
function gear(g: Pen, x: number, y: number, r: number, color: number): void {
  const pts: number[] = [];
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI * 2) / 32;
    const d = i % 4 < 2 ? r : r * 0.74;
    pts.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.poly(pts).fill({ color }).poly(pts).stroke({ width: 7, color: INK, join: 'bevel' });
  g.circle(x, y, r * 0.3).fill({ color: 0x3a4250 }).circle(x, y, r * 0.3).stroke({ width: 5, color: INK });
}

/** Draws frame `bit` about (x, y), in a square CELL across. */
export function drawBit(g: Pen, bit: Bit, x: number, y: number): void {
  const R = CELL / 2 - 6;
  switch (bit) {
    case 'spark': {
      const pts = starPts(x, y, R, 0.28, 4, Math.PI / 4);
      g.poly(pts).fill({ color: 0xfff6c8 }).poly(pts).stroke({ width: 6, color: INK, join: 'bevel' });
      break;
    }
    case 'glint':
      // no line round it: a speck of light on whatever it flies over
      g.poly(starPts(x, y, R, 0.12, 4)).fill({ color: 0xffffff });
      g.circle(x, y, R * 0.22).fill({ color: 0xffffff });
      break;
    case 'smoke':
      for (const [dx, dy, r] of [[-16, 8, 30], [16, 6, 28], [0, -12, 34]]) {
        g.circle(x + dx, y + dy, r).fill({ color: 0xffffff }).circle(x + dx, y + dy, r).stroke({ width: 7, color: INK });
      }
      // the three again without their lines, so only the outer edge keeps one
      for (const [dx, dy, r] of [[-16, 8, 26.5], [16, 6, 24.5], [0, -12, 30.5]]) g.circle(x + dx, y + dy, r).fill({ color: 0xffffff });
      break;
    case 'gear':
    case 'brass':
      gear(g, x, y, R * 0.92, bit === 'gear' ? STEEL : BRASS);
      break;
    case 'screw':
      g.moveTo(x - R * 0.7, y).lineTo(x + R * 0.6, y).moveTo(x + R * 0.6, y - R * 0.35).lineTo(x + R * 0.6, y + R * 0.35);
      g.stroke({ width: 18, color: INK, cap: 'round' });
      g.moveTo(x - R * 0.7, y).lineTo(x + R * 0.6, y).stroke({ width: 8, color: 0xb8c2d0, cap: 'round' });
      g.moveTo(x + R * 0.6, y - R * 0.35).lineTo(x + R * 0.6, y + R * 0.35).stroke({ width: 9, color: BRASS, cap: 'round' });
      break;
    case 'spring': {
      const pts: number[] = [];
      for (let j = 0; j < 6; j++) pts.push(x + (j / 5 - 0.5) * R * 1.5, y + (j % 2 ? 14 : -14));
      const line = (width: number, color: number): void => {
        g.moveTo(pts[0], pts[1]);
        for (let j = 2; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
        g.stroke({ width, color, cap: 'round', join: 'round' });
      };
      line(18, INK);
      line(8, 0xb8c2d0);
      break;
    }
    case 'shard': {
      const pts = [x, y - R, x + R * 0.6, y + R * 0.5, x - R * 0.5, y + R * 0.4];
      g.poly(pts).fill({ color: 0xffffff }).poly(pts).stroke({ width: 6, color: INK, join: 'bevel' });
      g.moveTo(x - R * 0.05, y - R * 0.6).lineTo(x - R * 0.2, y + R * 0.1).stroke({ width: 5, color: 0xffffff, cap: 'round' });
      break;
    }
    case 'ember':
      g.circle(x, y, R * 0.7).fill({ color: 0xffffff }).circle(x, y, R * 0.7).stroke({ width: 8, color: INK });
      break;
    default: {
      // chip: a broken corner of stone, its lit face pale
      const pts = [x - R * 0.7, y - R * 0.2, x - R * 0.1, y - R * 0.7, x + R * 0.7, y - R * 0.3, x + R * 0.5, y + R * 0.6, x - R * 0.4, y + R * 0.5];
      g.poly(pts).fill({ color: 0xffffff }).poly(pts).stroke({ width: 6, color: INK, join: 'bevel' });
    }
  }
}

let atlas: Record<Bit, Texture> | null | undefined;

/** The frames, by name, all of one texture; null where there is no canvas to bake them on (the
 *  tests): the effects draw their shapes then. */
export function particleAtlas(): Record<Bit, Texture> | null {
  if (atlas !== undefined) return atlas;
  try {
    const rows = Math.ceil(BITS.length / COLS);
    const baked = bakeCanvas(COLS * CELL, rows * CELL);
    if (!baked) return (atlas = null);
    const pen = new CanvasPen(baked.ctx);
    BITS.forEach((bit, i) => drawBit(pen, bit, (i % COLS) * CELL + CELL / 2, Math.floor(i / COLS) * CELL + CELL / 2));
    const source = Texture.from(baked.c).source;
    const out = {} as Record<Bit, Texture>;
    BITS.forEach((bit, i) => {
      out[bit] = new Texture({ source, frame: new Rectangle((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL) });
    });
    return (atlas = out);
  } catch {
    return (atlas = null);
  }
}
