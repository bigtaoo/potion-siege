// The streak counter's look for E's killFx.ts (visual-polish-plan A.2: "⚙×N" in gold, bouncing):
// a brass gear lit from the upper left, the count in gold with the numbers' line and shadow, and a
// bounce that overshoots and rings down instead of a plain shrink.

import type { Graphics, TextStyleOptions } from 'pixi.js';
import { numeral } from './numerals';
import { P } from './palette';

/** The count's style at font `size`: gold in the dark line, its shadow down and to the right. */
export function streakStyle(size: number): TextStyleOptions {
  return { fill: P.gold, ...numeral(size), stroke: { color: P.line, width: Math.max(6, size / 7), join: 'round' } };
}

/** A brass gear of radius `r` at (x, y), turned by `angle`: eight teeth, the light on its upper left. */
export function brassGear(g: Graphics, x: number, y: number, r: number, angle: number, alpha = 1): Graphics {
  const pts: number[] = [];
  for (let i = 0; i < 32; i++) {
    const a = angle + (i * Math.PI * 2) / 32;
    const d = i % 4 < 2 ? r : r * 0.74;
    pts.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.poly(pts).fill({ color: P.brass, alpha }).stroke({ width: Math.max(3, r / 6), color: P.line, join: 'bevel', alpha });
  g.circle(x - r * 0.18, y - r * 0.18, r * 0.42).fill({ color: P.brassLight, alpha: 0.55 * alpha });
  return g.circle(x, y, r * 0.3).fill({ color: P.brassDark, alpha }).stroke({ width: Math.max(2, r / 10), color: P.line, alpha });
}

/** How long a bounce rings, and how fast. */
export const BOUNCE_TIME = 0.45;
const RING = 0.18;

/** The scale `t` seconds after a kick of `amp` (0.25 for a kill, more for a milestone): up at
 *  once, down past 1, back up a little, settled by BOUNCE_TIME. */
export function bounce(t: number, amp: number): number {
  if (t >= BOUNCE_TIME) return 1;
  return 1 + amp * Math.exp(-t / 0.12) * Math.cos((t / RING) * Math.PI * 2);
}
