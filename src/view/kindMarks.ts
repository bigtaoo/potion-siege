// The colourblind marks: with the switch on (access.ts) each potion kind wears a shape of its
// own beside its colour, in light on a dark disc, so the nine kinds read apart without their
// colours, in grey too. The shapes differ in outline (points, sides, holes), not in shade.

import type { Graphics } from 'pixi.js';
import type { ByKind } from '../sim/kinds2Hooks';
import type { HeroKind } from '../sim/types';

const FILL = 0xfff6e0;
const DISC = 0x0e0c12;

/** The mark of `kind` centred on (x, y), `r` the disc's radius. */
export function kindMark(g: Graphics, kind: HeroKind, x: number, y: number, r: number): void {
  g.circle(x, y, r).fill({ color: DISC, alpha: 0.82 }).stroke({ width: Math.max(2, r / 8), color: FILL, alpha: 0.9 });
  const s = r * 0.62;
  SHAPES[kind]?.(g, x, y, s);
}

export type Shape = (g: Graphics, x: number, y: number, s: number) => void;

/** One shape a kind, each about `s` from its middle to its rim; S18's three come with their chunk. */
export const SHAPES: ByKind<Shape> = {
  // a diamond: the arcane rune
  arcane: (g, x, y, s) => void g.poly([x, y - s, x + s * 0.7, y, x, y + s, x - s * 0.7, y]).fill(FILL),
  // a triangle, point up: the flame
  fire: (g, x, y, s) => void g.poly([x, y - s, x + s * 0.95, y + s * 0.75, x - s * 0.95, y + s * 0.75]).fill(FILL),
  // three crossed bars: the snowflake
  ice: (g, x, y, s) => {
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 2;
      g.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s).lineTo(x - Math.cos(a) * s, y - Math.sin(a) * s);
    }
    g.stroke({ width: s * 0.32, color: FILL, cap: 'round' });
  },
  // a zigzag bolt
  lightning: (g, x, y, s) =>
    void g
      .poly([
        x + s * 0.3, y - s, x - s * 0.55, y + s * 0.12, x - s * 0.02, y + s * 0.12,
        x - s * 0.3, y + s, x + s * 0.55, y - s * 0.15, x + s * 0.04, y - s * 0.15,
      ])
      .fill(FILL),
  // a drop, round at the foot and pointed at the top
  poison: (g, x, y, s) => {
    g.circle(x, y + s * 0.3, s * 0.62).fill(FILL);
    g.poly([x, y - s, x + s * 0.56, y + s * 0.05, x - s * 0.56, y + s * 0.05]).fill(FILL);
  },
  // two waves, one over the other
  wind: (g, x, y, s) => {
    for (const dy of [-0.36, 0.36]) {
      const yy = y + dy * s;
      g.moveTo(x - s, yy).bezierCurveTo(x - s * 0.5, yy - s * 0.45, x, yy + s * 0.45, x + s, yy - s * 0.1);
    }
    g.stroke({ width: s * 0.3, color: FILL, cap: 'round' });
  },
  // a ring: the sun's disc with a hole in it
  light: (g, x, y, s) => void g.circle(x, y, s * 0.72).stroke({ width: s * 0.34, color: FILL }),
  // a square: the ingot
  metal: (g, x, y, s) => void g.rect(x - s * 0.7, y - s * 0.7, s * 1.4, s * 1.4).fill(FILL),
  // a leaf, slanting, pointed at both ends
  vine: (g, x, y, s) =>
    void g
      .moveTo(x - s * 0.9, y + s * 0.9)
      .quadraticCurveTo(x - s * 0.9, y - s * 0.9, x + s * 0.9, y - s * 0.9)
      .quadraticCurveTo(x + s * 0.9, y + s * 0.9, x - s * 0.9, y + s * 0.9)
      .fill(FILL),
};
