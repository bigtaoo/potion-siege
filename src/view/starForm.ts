// How a potion of one to three stars shows its level: one bottle, not copies of it, standing
// taller with each star, a glow of its liquid round it that brightens with each star, a silver
// tiara at two stars and a gold crown at three, sat on its mouth so its mark rises out of it.
// The top level is the ultimate (figures.ts). All of it is drawn, from the one baked bottle.

import { Graphics, GraphicsContext } from 'pixi.js';
import type { ByKind } from '../sim/kinds2Hooks';
import type { HeroKind } from '../sim/types';
import { INK } from './potionMarks';

/** Per star, 1-3: the bottle's height against a one-star one, and the glow round it (0: none). */
export const STAR_FORMS = [
  { grow: 1, glow: 0 },
  { grow: 1.14, glow: 1 },
  { grow: 1.28, glow: 2 },
] as const;

/** A level 1-3 potion's height against a one-star one. */
export function starGrow(star: number): number {
  return STAR_FORMS[Math.max(0, Math.min(STAR_FORMS.length, star) - 1)]!.grow;
}

/** How wide each bottle's mouth is, as a fraction of its art's width (measured from art/web). */
const LIP: ByKind<number> = {
  arcane: 0.86,
  fire: 0.46,
  ice: 0.43,
  lightning: 0.44,
  poison: 0.46,
  wind: 0.36,
  light: 0.37,
  metal: 0.34,
  vine: 0.37,
};

/** The size the crowns are drawn at: one unit of width, scaled to the mouth they sit on. */
const UNIT = 100;
const SILVER = { fill: 0xdfe6ee, shade: 0x9aa7b4, gem: 0x6fd8ff };
const GOLD = { fill: 0xffcf3a, shade: 0xd08a12, gem: 0xe8344a };

/** A crown UNIT wide with its band's bottom edge at y = 0 and `points` points rising up. */
function crown(points: number, tall: number, c: { fill: number; shade: number; gem: number }): GraphicsContext {
  const w = UNIT;
  const band = UNIT * 0.2;
  const g = new GraphicsContext();
  const pts: number[] = [-w / 2, 0, -w / 2, -band];
  for (let i = 0; i < points; i++) {
    const x0 = -w / 2 + (w * i) / points;
    const x1 = -w / 2 + (w * (i + 1)) / points;
    // the middle point stands tallest
    const mid = 1 - Math.abs(i - (points - 1) / 2) / points;
    pts.push((x0 + x1) / 2, -band - tall * (0.7 + 0.3 * mid), x1, -band);
  }
  pts.push(w / 2, 0);
  g.poly(pts).fill(c.fill).stroke({ width: UNIT * 0.06, color: INK, join: 'round' });
  g.rect(-w / 2 + 3, -band * 0.45, w - 6, band * 0.4).fill({ color: c.shade, alpha: 0.8 });
  // a ball on each point and a gem on the band's middle
  for (let i = 0; i < points; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / points;
    const mid = 1 - Math.abs(i - (points - 1) / 2) / points;
    g.circle(x, -band - tall * (0.7 + 0.3 * mid), UNIT * 0.055).fill(c.fill).stroke({ width: UNIT * 0.035, color: INK });
  }
  g.circle(0, -band * 0.5, UNIT * 0.08).fill(c.gem).stroke({ width: UNIT * 0.035, color: INK });
  return g;
}

let crowns: GraphicsContext[] | null = null;

/** The crown a level `star` potion wears, none for one star (nor the ultimate). */
export function crownContext(star: number): GraphicsContext | null {
  crowns ??= [crown(3, UNIT * 0.22, SILVER), crown(5, UNIT * 0.36, GOLD)];
  return star === 2 ? crowns[0]! : star === 3 ? crowns[1]! : null;
}

/** Puts the crown of a level `star` potion of `kind` on `g` (its context shared, so nothing is
 *  tessellated per frame): its band's bottom on its mouth at (x, y), `bw` the bottle's width. */
export function wearCrown(g: Graphics, kind: HeroKind, star: number, x: number, y: number, bw: number): void {
  const ctx = crownContext(star);
  g.visible = ctx !== null;
  if (!ctx) return;
  if (g.context !== ctx) g.context = ctx;
  // as wide as the mouth and a little over, no narrower than a stubby neck can carry
  const k = (Math.max(0.4, LIP[kind] ?? 0.4) * bw * 1.08) / UNIT;
  g.scale.set(k);
  g.position.set(x, y + UNIT * 0.06 * k);
}

/** The glow of a level `star` potion's liquid round it, under it: none at one star, then a
 *  soft halo, then a brighter one with a pulsing core. (x, y) its middle, `h` its height. */
export function starGlow(g: Graphics, star: number, x: number, y: number, h: number, color: number, alpha: number, time: number, phase: number): void {
  const level = star >= 1 && star <= STAR_FORMS.length ? STAR_FORMS[star - 1]!.glow : 0;
  if (level === 0 || alpha <= 0) return;
  const pulse = 0.85 + 0.15 * Math.sin(time * 3 + phase);
  if (level === 1) {
    g.circle(x, y, h * 0.5).fill({ color, alpha: 0.26 * alpha });
    return;
  }
  g.circle(x, y, h * 0.58 * pulse).fill({ color, alpha: 0.3 * alpha });
  g.circle(x, y, h * 0.42).fill({ color, alpha: 0.32 * alpha });
  g.circle(x, y, h * 0.26).fill({ color: 0xffffff, alpha: 0.22 * alpha });
}
