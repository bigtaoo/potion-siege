// Batch 2's hits (ref/design/s18-units-batch2.md): the amber's resin glob bursting into sticky
// drips, the comet's shell landing in a flash with a crater ring and star sparks, the charm's kiss
// rising off its target as a ring of little hearts. Joined into K2_HITS (hits.ts).

import type { Graphics } from 'pixi.js';
import type { HitDraw } from '../effects';
import { INK } from '../potionMarks';

const RESIN = 0xe8a020;
const RESIN_HI = 0xffe08a;
const NIGHT = 0x2b3a8f;
const STAR = 0xfff3b0;
const ROSE = 0xe8508a;
const BLUSH = 0xffc2d8;

const easeOut = (p: number): number => 1 - (1 - p) * (1 - p);

/** A heart, its point at the foot, about `s` from its middle to its rim. */
export function heart(g: Graphics, x: number, y: number, s: number): Graphics {
  return g
    .moveTo(x, y + s)
    .bezierCurveTo(x - s * 1.4, y, x - s * 0.9, y - s * 1.1, x, y - s * 0.45)
    .bezierCurveTo(x + s * 0.9, y - s * 1.1, x + s * 1.4, y, x, y + s);
}

/** A five-point star, about `s` from its middle to its points. */
export function star5(g: Graphics, x: number, y: number, s: number, turn = 0): Graphics {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const ang = turn - Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? s * 0.45 : s;
    pts.push(x + Math.cos(ang) * d, y + Math.sin(ang) * d);
  }
  return g.poly(pts);
}

const amber: HitDraw = (g, x, y, radius, p, a, e, seed) => {
  // the glob: a golden blob that flattens out as it sets
  const r = Math.max(18, radius * 0.5) * (0.6 + 0.4 * e);
  g.ellipse(x, y, r, r * (1 - 0.35 * p)).fill({ color: RESIN, alpha: a * 0.85 }).stroke({ width: 5, color: INK, alpha: a });
  g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.18).fill({ color: RESIN_HI, alpha: a });
  // the drips: thrown out and sagging
  for (let i = 0; i < 5; i++) {
    const ang = seed + (i * Math.PI * 2) / 5;
    const d = r * (1 + 0.8 * easeOut(p));
    const dx = x + Math.cos(ang) * d;
    const dy = y + Math.sin(ang) * d * 0.7 + 18 * p * p;
    g.ellipse(dx, dy, 6, 8 + 4 * p).fill({ color: RESIN, alpha: a }).stroke({ width: 2.5, color: INK, alpha: a });
  }
};

const comet: HitDraw = (g, x, y, radius, p, a, e, seed) => {
  // the flash, quick, then the crater's ring spreading flat
  const r = Math.max(30, radius) * (0.35 + 0.65 * e);
  if (p < 0.35) g.circle(x, y, r * 0.55 * (1 - p)).fill({ color: STAR, alpha: a * (1 - p / 0.35) });
  g.ellipse(x, y, r, r * 0.55).stroke({ width: 11, color: INK, alpha: a * 0.7 });
  g.ellipse(x, y, r, r * 0.55).stroke({ width: 6, color: NIGHT, alpha: a });
  // the sparks: little stars flung out and up
  for (let i = 0; i < 5; i++) {
    const ang = seed + (i * Math.PI * 2) / 5;
    const d = r * (0.4 + 0.7 * easeOut(p));
    star5(g, x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.55 - 40 * p, 9 * (1 - p * 0.5), seed + p * 3)
      .fill({ color: STAR, alpha: a })
      .stroke({ width: 2.5, color: INK, alpha: a, join: 'round' });
  }
};

const charm: HitDraw = (g, x, y, radius, p, a, e, seed) => {
  // a soft blush ring, then hearts rising off the target
  const r = Math.max(20, radius * 0.6) * (0.5 + 0.5 * e);
  g.circle(x, y, r).stroke({ width: 4, color: BLUSH, alpha: a * 0.8 });
  for (let i = 0; i < 4; i++) {
    const ang = seed + (i * Math.PI) / 2;
    const hx = x + Math.cos(ang) * r * 0.8;
    const hy = y + Math.sin(ang) * r * 0.5 - 50 * easeOut(p);
    heart(g, hx, hy, 9 * (1 - p * 0.3)).fill({ color: ROSE, alpha: a }).stroke({ width: 2.5, color: INK, alpha: a, join: 'round' });
  }
};

export const B2_HITS = { amber, comet, charm };

/** How long each lasts, in seconds. */
export const B2_HIT_TIME = { amber: 0.45, comet: 0.5, charm: 0.5 };
