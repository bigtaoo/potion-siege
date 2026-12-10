// A rune stone drawn in code (ref/design/s19-runes.md section 8): a hexagonal stone in its tier's
// colour (S17's rarity colours), a white sign of its kind in the middle: swift two arrows, keen a
// star, sweep a wave, hunter a crown, bulwark battlements, resonance a ring. An empty slot is the
// same hexagon, hollow.

import { Graphics } from 'pixi.js';
import { runeKind, runeTier, type RuneKind } from '../../sim/runeCodes';
import { P } from '../kit';

/** S17's rarity colours by tier (view/home/cardBar.ts RARITY_COLOR), common to legendary. */
export const TIER_COLOR = [0x9fa8b0, 0x3f8cf0, 0xa452e8, 0xf2a52a] as const;

/** The hexagon's corners, point up, of radius `r`. */
function hex(r: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    out.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  return out;
}

/** The sign of kind `k`, white, `r` the stone's radius. */
function sign(g: Graphics, k: RuneKind, r: number): void {
  const s = r * 0.42;
  const line = { width: Math.max(3, r * 0.12), color: 0xffffff, cap: 'round', join: 'round' } as const;
  switch (k) {
    case 'swift':
      // two arrowheads pointing right
      for (const dx of [-0.45, 0.25]) g.moveTo((dx - 0.2) * s * 1.6, -s * 0.7).lineTo((dx + 0.25) * s * 1.6, 0).lineTo((dx - 0.2) * s * 1.6, s * 0.7);
      g.stroke(line);
      break;
    case 'keen': {
      const pts: number[] = [];
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 4;
        const d = i % 2 ? s * 0.38 : s;
        pts.push(Math.cos(a) * d, Math.sin(a) * d);
      }
      g.poly(pts).fill(0xffffff);
      break;
    }
    case 'sweep':
      for (const dy of [-0.35, 0.35]) {
        g.moveTo(-s, dy * s);
        g.bezierCurveTo(-s * 0.5, (dy - 0.6) * s, -s * 0.1, (dy + 0.6) * s, s * 0.2, dy * s);
        g.bezierCurveTo(s * 0.5, (dy - 0.5) * s, s * 0.8, (dy + 0.3) * s, s, dy * s);
      }
      g.stroke(line);
      break;
    case 'hunter':
      g.poly([-s, s * 0.6, -s, -s * 0.5, -s * 0.5, 0, 0, -s * 0.8, s * 0.5, 0, s, -s * 0.5, s, s * 0.6]).fill(0xffffff);
      break;
    case 'bulwark':
      g.poly([-s, s * 0.7, -s, -s * 0.7, -s * 0.5, -s * 0.7, -s * 0.5, -s * 0.25, -s * 0.15, -s * 0.25, -s * 0.15, -s * 0.7, s * 0.15, -s * 0.7,
        s * 0.15, -s * 0.25, s * 0.5, -s * 0.25, s * 0.5, -s * 0.7, s, -s * 0.7, s, s * 0.7]).fill(0xffffff);
      break;
    case 'resonance':
      g.circle(0, 0, s * 0.8).stroke(line).circle(0, 0, s * 0.25).fill(0xffffff);
      break;
    default:
      // a code out of range draws a bare stone
  }
}

/** The stone of rune `code`, `r` its radius; null draws an empty slot. */
export function runeStone(code: number | null, r: number): Graphics {
  const g = new Graphics();
  if (code === null) {
    g.poly(hex(r)).fill({ color: P.ink, alpha: 0.08 }).stroke({ width: Math.max(3, r * 0.08), color: P.inkSoft, alpha: 0.6 });
    return g;
  }
  const color = TIER_COLOR[runeTier(code)] ?? TIER_COLOR[0];
  g.poly(hex(r + r * 0.08)).fill(P.line);
  g.poly(hex(r)).fill(color);
  // a lighter facet at the top, a darker one at the foot: the stone reads as cut
  g.poly([0, -r, r * 0.87, -r * 0.5, 0, -r * 0.2, -r * 0.87, -r * 0.5]).fill({ color: 0xffffff, alpha: 0.22 });
  g.poly([0, r, r * 0.87, r * 0.5, 0, r * 0.2, -r * 0.87, r * 0.5]).fill({ color: 0x000000, alpha: 0.18 });
  sign(g, runeKind(code), r);
  return g;
}
