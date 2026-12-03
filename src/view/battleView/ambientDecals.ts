// Wear on the road the clockwork army marches down, drawn once over the field art: two faint
// wheel ruts down the middle, a few cracks, oil stains, and a handful of shed parts (a cog half
// sunk in the ground, loose nuts), lit from the top left like the rest of the scene. Faint and
// few, so the road still reads clean under the enemies; laid out afresh for each chapter.

import type { Graphics } from 'pixi.js';
import { hash } from './ambient';

/** The stretch of road the wear lies on: down the middle, from below the top to the wall. */
const MID = 540;
const SPAN = 170;
const Y0 = 260;
const Y1 = 1400;
/** The ruts' half spacing and the colours: worn earth, the parts' iron, its lit edge. */
const RUT = 74;
const DIRT = 0x3a2e24;
const IRON = 0x4d4239;
const LIT = 0xe8dcc4;

/** A seed for each chapter's field, so each lays its wear out its own way. */
function seedOf(key: string): number {
  let n = 0;
  for (const ch of key) n = (n * 31 + ch.charCodeAt(0)) % 9973;
  return n;
}

export function roadDecals(g: Graphics, key: string): void {
  const seed = seedOf(key);
  const r = (k: number): number => hash(seed + k * 1.37);
  ruts(g, r);
  for (let i = 0; i < 3; i++) stain(g, MID + (r(10 + i) - 0.5) * 2 * SPAN, Y0 + r(20 + i) * (Y1 - Y0), 40 + r(30 + i) * 40, r);
  for (let i = 0; i < 5; i++) crack(g, MID + (r(40 + i) - 0.5) * 2 * SPAN, Y0 + r(50 + i) * (Y1 - Y0), r(60 + i) * Math.PI * 2, (k) => r(70 + i * 10 + k));
  for (let i = 0; i < 3; i++) cog(g, MID + (r(130 + i) - 0.5) * 2.2 * SPAN, Y0 + 80 + r(140 + i) * (Y1 - Y0 - 160), 12 + r(150 + i) * 8, r(160 + i));
  for (let i = 0; i < 6; i++) nut(g, MID + (r(170 + i) - 0.5) * 2.4 * SPAN, Y0 + r(180 + i) * (Y1 - Y0), 4 + r(190 + i) * 2.5, r(200 + i));
}

/** Two wheel ruts down the road, wandering a little side to side, worn in patches and fading out
 *  toward both ends rather than stopping short. */
function ruts(g: Graphics, r: (k: number) => number): void {
  const step = 40;
  for (const side of [-1, 1]) {
    const x = (y: number): number => MID + side * RUT + Math.sin(y / 260 + r(1) * 6) * 18;
    for (let y = Y0; y < Y1; y += step) {
      const along = Math.sin((Math.PI * (y + step / 2 - Y0)) / (Y1 - Y0)) ** 0.8;
      const patch = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(y / 170 + r(2 + side) * 9));
      const fade = along * patch;
      for (const [w, a] of [[22, 0.07], [5, 0.06]] as const) {
        g.moveTo(x(y), y).lineTo(x(y + step), y + step).stroke({ width: w, color: DIRT, alpha: a * fade, cap: 'butt' });
      }
    }
  }
}

/** A dark, uneven oil stain about `d` across at (x, y). */
function stain(g: Graphics, x: number, y: number, d: number, r: (k: number) => number): void {
  for (let k = 0; k < 3; k++) {
    const ox = (r(x + k) - 0.5) * d * 0.5;
    const oy = (r(y + k) - 0.5) * d * 0.3;
    g.ellipse(x + ox, y + oy, d * (0.35 + 0.2 * r(k + d)), d * (0.2 + 0.12 * r(k + 2 * d))).fill({ color: 0x1e1812, alpha: 0.07 });
  }
}

/** A crack from (x, y) heading `a`, in short jagged steps, with one branch off it. */
function crack(g: Graphics, x: number, y: number, a: number, r: (k: number) => number): void {
  let px = x;
  let py = y;
  g.moveTo(px, py);
  let first = a;
  for (let k = 0; k < 5; k++) {
    a += (r(k) - 0.5) * 1.2;
    if (k === 0) first = a;
    const l = 12 + r(k + 5) * 14;
    px += Math.cos(a) * l;
    py += Math.sin(a) * l;
    g.lineTo(px, py);
    if (k === 2) {
      g.lineTo(px + Math.cos(a + 0.9) * 16, py + Math.sin(a + 0.9) * 16);
      g.moveTo(px, py);
    }
  }
  g.stroke({ width: 2, color: DIRT, alpha: 0.22, cap: 'round', join: 'round' });
  // the far lip of its first step catches the light from the top left
  g.moveTo(x + 1.5, y + 1.5).lineTo(x + 1.5 + Math.cos(first) * 12, y + 1.5 + Math.sin(first) * 12).stroke({ width: 1, color: LIT, alpha: 0.14 });
}

/** A cog of radius `rad` half sunk in the road at (x, y), turned `turn` of a tooth. */
function cog(g: Graphics, x: number, y: number, rad: number, turn: number): void {
  const teeth = 8;
  const pts: number[] = [];
  for (let k = 0; k < teeth * 4; k++) {
    const a = ((k + turn * 4) / (teeth * 4)) * Math.PI * 2;
    const out = k % 4 < 2 ? rad : rad * 0.78;
    pts.push(x + Math.cos(a) * out, y + Math.sin(a) * out);
  }
  // its shadow down and right of it, the iron, the lit top-left rim, the axle hole
  g.poly(pts.map((p) => p + 3)).fill({ color: 0x000000, alpha: 0.16 });
  g.poly(pts).fill({ color: IRON, alpha: 0.6 });
  const lip = rad * 0.62;
  g.moveTo(x + Math.cos(Math.PI * 0.95) * lip, y + Math.sin(Math.PI * 0.95) * lip).arc(x, y, lip, Math.PI * 0.95, Math.PI * 1.55).stroke({ width: 2, color: LIT, alpha: 0.28 });
  g.circle(x, y, rad * 0.28).fill({ color: 0x1e1812, alpha: 0.55 });
}

/** A loose hex nut of radius `rad` at (x, y), turned `turn` of a side. */
function nut(g: Graphics, x: number, y: number, rad: number, turn: number): void {
  const pts: number[] = [];
  for (let k = 0; k < 6; k++) {
    const a = ((k + turn) / 6) * Math.PI * 2;
    pts.push(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  g.poly(pts.map((p) => p + 1.5)).fill({ color: 0x000000, alpha: 0.18 });
  g.poly(pts).fill({ color: IRON, alpha: 0.7 });
  g.circle(x - rad * 0.3, y - rad * 0.3, rad * 0.3).fill({ color: LIT, alpha: 0.35 });
}
