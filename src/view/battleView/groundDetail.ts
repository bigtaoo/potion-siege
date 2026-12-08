// Small detail scattered over the field's open middle, where the art is a wide plain stretch: grit,
// pebbles lit from the top left, worn flat stones, scuffs trodden down the way the army marches,
// and a touch of the chapter's own (grass tufts, snow, rail splinters, soot, brass shavings).
// Faint and fine-grained, so the ground has a grain without anything reading as a thing on it;
// drawn with the road's wear into the one texture baked per chapter (groundBake.ts).

import { hash } from './ambient';
import type { Pen } from './decalPen';

/** Where the detail lies: the field's width less a margin, from below the top to above the wall. */
const X0 = 60;
const X1 = 1020;
/** Its middle, where it gathers thickest, and how far either side it thins out. */
const MID = 540;
const HALF = 420;

/** A chapter's ground: its shade and lit colours, and what of its own lies about. */
interface Ground {
  dark: number;
  lit: number;
  own: 'tufts' | 'snow' | 'splinters' | 'soot' | 'shavings';
  /** That detail's colour. */
  tone: number;
}

const GROUNDS: Record<string, Ground> = {
  bg_field: { dark: 0x2e2a1c, lit: 0xf0e4c8, own: 'tufts', tone: 0x5f7a2a },
  bg_snow: { dark: 0x3a4250, lit: 0xffffff, own: 'snow', tone: 0xf4f8ff },
  bg_rail: { dark: 0x2a2420, lit: 0xe0d4c0, own: 'splinters', tone: 0x5a3c22 },
  bg_foundry: { dark: 0x1c1410, lit: 0xffc890, own: 'soot', tone: 0x140e0a },
  bg_clock: { dark: 0x10131c, lit: 0xd0d8f0, own: 'shavings', tone: 0xc89a40 },
};

/** How much of the detail a spot `x` across gets: all of it down the middle, a third at the sides. */
const density = (x: number): number => 1 - 0.66 * Math.min(1, Math.abs(x - MID) / HALF);

/** Draws `key`'s ground detail with `g` between `y0` and `y1` down the field, laid out from `seed`. */
export function groundDetail(g: Pen, key: string, seed: number, y0: number, y1: number): void {
  const look = GROUNDS[key] ?? GROUNDS.bg_field;
  const r = (k: number): number => hash(seed * 0.71 + k * 2.13);
  const span = y1 - y0;
  /** The k-th spot: across the field, kept or not by the density there. */
  const spot = (k: number): [number, number] | null => {
    const x = X0 + r(k) * (X1 - X0);
    return r(k + 0.5) < density(x) ? [x, y0 + r(k + 0.25) * span] : null;
  };
  for (let i = 0; i < 14; i++) {
    const at = spot(1000 + i);
    if (at) slab(g, at[0], at[1], 26 + r(1100 + i) * 24, look, (k) => r(1200 + i * 16 + k));
  }
  for (let i = 0; i < 30; i++) {
    const at = spot(2000 + i);
    if (at) scuff(g, at[0], at[1], 14 + r(2100 + i) * 16, look);
  }
  for (let i = 0; i < 260; i++) {
    const at = spot(3000 + i);
    if (at) g.circle(at[0], at[1], 0.9 + r(3100 + i) * 1.1).fill({ color: r(3200 + i) < 0.6 ? look.dark : look.lit, alpha: 0.2 });
  }
  for (let i = 0; i < 110; i++) {
    const at = spot(4000 + i);
    if (at) pebble(g, at[0], at[1], 3 + r(4100 + i) * 4, r(4200 + i), look);
  }
  for (let i = 0; i < 22; i++) {
    const at = spot(5000 + i);
    if (at) own(g, at[0], at[1], look, (k) => r(5100 + i * 16 + k));
  }
}

/** A worn flat stone about `d` across: a faint uneven patch, its far lip lit. */
function slab(g: Pen, x: number, y: number, d: number, look: Ground, r: (k: number) => number): void {
  const pts: number[] = [];
  const n = 6;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + r(k) * 0.5;
    const out = d * (0.75 + r(k + 8) * 0.35);
    pts.push(x + Math.cos(a) * out, y + Math.sin(a) * out * 0.62);
  }
  g.poly(pts).fill({ color: look.dark, alpha: 0.09 });
  // its top-left edge, from the third corner to the fifth, catches the light
  g.moveTo(pts[4], pts[5]).lineTo(pts[6], pts[7]).lineTo(pts[8], pts[9]).stroke({ width: 1.5, color: look.lit, alpha: 0.15, join: 'round' });
}

/** A pair of short scuffs down the road, `l` long: feet trodden the way the army comes. */
function scuff(g: Pen, x: number, y: number, l: number, look: Ground): void {
  for (const dx of [-4, 4]) g.moveTo(x + dx, y).lineTo(x + dx * 1.4, y + l).stroke({ width: 3, color: look.dark, alpha: 0.11, cap: 'round' });
}

/** A pebble `rad` across, its shadow down and right, its top left lit. */
function pebble(g: Pen, x: number, y: number, rad: number, turn: number, look: Ground): void {
  const w = rad * (1 + turn * 0.4);
  g.ellipse(x + 1.5, y + 1.5, w, rad * 0.75).fill({ color: 0x000000, alpha: 0.18 });
  g.ellipse(x, y, w, rad * 0.75).fill({ color: look.dark, alpha: 0.4 });
  g.circle(x - w * 0.35, y - rad * 0.25, rad * 0.35).fill({ color: look.lit, alpha: 0.28 });
}

/** One bit of the chapter's own detail at (x, y). */
function own(g: Pen, x: number, y: number, look: Ground, r: (k: number) => number): void {
  switch (look.own) {
    case 'tufts':
      for (let k = 0; k < 4; k++) {
        const a = -Math.PI / 2 + (r(k) - 0.5) * 1.3;
        const l = 7 + r(k + 4) * 7;
        const bx = x + (k - 1.5) * 2.5;
        g.moveTo(bx, y).lineTo(bx + Math.cos(a) * l, y + Math.sin(a) * l).stroke({ width: 2, color: look.tone, alpha: 0.42, cap: 'round' });
      }
      break;
    case 'snow':
      g.ellipse(x, y, 16 + r(0) * 18, 6 + r(1) * 6).fill({ color: look.tone, alpha: 0.16 });
      g.ellipse(x - 4, y - 2, 8 + r(2) * 8, 3 + r(3) * 2).fill({ color: look.tone, alpha: 0.18 });
      break;
    case 'splinters':
      for (let k = 0; k < 2; k++) {
        const a = r(k) * Math.PI;
        const l = 8 + r(k + 2) * 10;
        const dx = Math.cos(a) * l * 0.5;
        const dy = Math.sin(a) * l * 0.5;
        const sy = y + k * 6;
        g.moveTo(x - dx, sy - dy).lineTo(x + dx, sy + dy).stroke({ width: 2.5, color: look.tone, alpha: 0.4, cap: 'round' });
      }
      break;
    case 'soot':
      g.ellipse(x, y, 18 + r(0) * 16, 9 + r(1) * 8).fill({ color: look.tone, alpha: 0.08 });
      if (r(2) < 0.5) g.circle(x + (r(3) - 0.5) * 16, y + (r(4) - 0.5) * 8, 1.6).fill({ color: look.lit, alpha: 0.35 });
      break;
    default:
      // shavings: a curl or two of brass off the clockwork, catching the light
      for (let k = 0; k < 2; k++) {
        const a = r(k) * Math.PI * 2;
        const cx = x + k * 7;
        g.moveTo(cx + Math.cos(a) * 4, y + Math.sin(a) * 4).arc(cx, y, 4, a, a + 3.6).stroke({ width: 1.5, color: look.tone, alpha: 0.4, cap: 'round' });
      }
  }
}
