// The three materials every surface is made of (visual-polish-plan §1.3), light from the upper left:
// - walnut: dark wood with thin grain strips, for bands, side boards and the bodies of buttons
// - brass: every frame, rim and medallion, lit along its top edge and shaded along its bottom
// - parchment: panels, cards and notes, with ink words
// and the readout plate the battle's numbers sit on over the field: walnut, a little see-through,
// in a thin brass rim.

import type { Graphics } from 'pixi.js';
import { P } from './palette';

/** `color` with each channel times `k`: 0.55 is the face of a button short of gold. */
export function shade(color: number, k: number): number {
  const c = (s: number): number => Math.min(255, Math.round(((color >> s) & 0xff) * k)) << s;
  return c(16) | c(8) | c(0);
}

/** How far in from `x` a rounded rect's edge is at height `yy` (for strips that stay inside it). */
function inAt(y: number, h: number, r: number, yy: number): number {
  const dy = yy < y + r ? y + r - yy : yy > y + h - r ? yy - (y + h - r) : 0;
  return dy <= 0 ? 0 : r - Math.sqrt(Math.max(0, r * r - dy * dy));
}

/** A walnut face over the rounded rect, its grain running across: `alpha` lets the field show through. */
export function walnut(g: Graphics, x: number, y: number, w: number, h: number, r: number, alpha = 1): Graphics {
  g.roundRect(x, y, w, h, r).fill({ color: P.wood, alpha });
  // the grain: a strip every 13 units, light and dark in turn, a little shorter than the board at its ends
  for (let yy = y + 7, i = 0; yy < y + h - 4; yy += 13, i++) {
    const d = inAt(y, h, r, yy) + 6 + (i % 3) * 9;
    if (w - 2 * d > 8) g.rect(x + d, yy, w - 2 * d, 2.5).fill({ color: i % 2 ? P.grainDark : P.grainLight, alpha });
  }
  // the top under the light a shade lighter, the bottom in the board's own shadow
  const band = Math.min(10, h / 4);
  g.roundRect(x + 3, y + 2, w - 6, band, Math.min(r, band / 2)).fill({ color: P.woodLight, alpha: 0.35 * alpha });
  g.roundRect(x + 3, y + h - band - 2, w - 6, band, Math.min(r, band / 2)).fill({ color: P.woodDark, alpha: 0.55 * alpha });
  return g;
}

/** A brass rim `width` thick around the rounded rect, lit on top, shaded on the bottom, in the dark line. */
export function brassRim(g: Graphics, x: number, y: number, w: number, h: number, r: number, width = 2): Graphics {
  const half = width / 2;
  g.roundRect(x - half, y - half, w + width, h + width, r + half).stroke({ width: 1.5, color: P.line, alignment: 1 });
  g.roundRect(x, y + 1, w, h, r).stroke({ width, color: P.brassDark, alignment: 0.5 });
  g.roundRect(x, y - 1, w, h, r).stroke({ width, color: P.brassLight, alignment: 0.5 });
  g.roundRect(x, y, w, h, r).stroke({ width, color: P.brass, alignment: 0.5 });
  return g;
}

/** A brass frame `t` thick around the rounded rect, its inner edge at (x, y, w, h): a bevel, lit
 *  above and shaded below, in the dark line. */
export function brassFrame(g: Graphics, x: number, y: number, w: number, h: number, r: number, t = 10): Graphics {
  const o = { x: x - t, y: y - t, w: w + 2 * t, h: h + 2 * t, r: r + t };
  g.roundRect(o.x, o.y, o.w, o.h, o.r).fill(P.brassDark).stroke({ width: 4, color: P.line });
  g.roundRect(o.x + 2, o.y + 2, o.w - 4, o.h - 6, o.r - 2).fill(P.brass);
  // the light on the top edge, from the upper left
  g.roundRect(o.x + o.r * 0.6, o.y + 3, o.w - o.r * 1.4, Math.max(2, t * 0.3), 2).fill({ color: P.brassLight, alpha: 0.9 });
  g.roundRect(x, y, w, h, r).stroke({ width: 3, color: P.line, alignment: 1 });
  return g;
}

/** A parchment face over the rounded rect, darker toward its edge, in the dark line. */
export function parchment(g: Graphics, x: number, y: number, w: number, h: number, r: number): Graphics {
  g.roundRect(x, y, w, h, r).fill(P.paperDark);
  g.roundRect(x + 5, y + 4, w - 10, h - 10, Math.max(2, r - 4)).fill(P.paper);
  return g.roundRect(x, y, w, h, r).stroke({ width: 4, color: P.line });
}

/** The readout plate's look (§1.3): walnut at READOUT.alpha in a 2-unit brass rim. */
export const READOUT = { alpha: 0.82, rim: 2, radius: 18 } as const;

/** A readout plate over the rect: the battle's numbers sit on these over the field. */
export function readout(g: Graphics, x: number, y: number, w: number, h: number): Graphics {
  const r = Math.min(READOUT.radius, h / 2);
  g.roundRect(x + 2, y + 4, w, h, r).fill({ color: P.shade, alpha: 0.3 });
  walnut(g, x, y, w, h, r, READOUT.alpha);
  return brassRim(g, x, y, w, h, r, READOUT.rim);
}
