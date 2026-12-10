// S18's three potions' hits (effects.ts MORE_HITS): the tide's wave rolling out in a ring with
// drops thrown off it, the stone's ground cracking under a burst of rubble, the umbra's hex sigil
// closing on its one target.

import type { Kind2 } from '../../sim/kinds2Hooks';
import type { HitDraw } from '../effects';
import { INK } from '../potionMarks';
import { B2_HIT_TIME, B2_HITS } from './hits2';

const WATER = 0x1fa3a8;
const FOAM = 0xd8fbff;
const CLAY = 0xb5652b;
const DUST = 0xe0b483;
const HEX = 0x6a4fd0;
const HEX_GLOW = 0xd6c8ff;

const easeOut = (p: number): number => 1 - (1 - p) * (1 - p);

const tide: HitDraw = (g, x, y, radius, p, a, e, seed) => {
  // the wave: a ring rolling out to the splash's edge, foam on its crest
  const r = radius * (0.3 + 0.7 * e);
  g.circle(x, y, r).fill({ color: WATER, alpha: a * 0.3 }).stroke({ width: 12, color: INK, alpha: a * 0.7 });
  g.circle(x, y, r).stroke({ width: 7, color: WATER, alpha: a });
  g.circle(x, y, r * 0.92).stroke({ width: 3, color: FOAM, alpha: a });
  for (let i = 0; i < 6; i++) {
    const ang = seed + (i * Math.PI) / 3;
    const d = r * (0.9 + 0.3 * p);
    g.circle(x + Math.cos(ang) * d, y + Math.sin(ang) * d - 24 * p, 7 * (1 - p * 0.6))
      .fill({ color: FOAM, alpha: a })
      .stroke({ width: 2.5, color: INK, alpha: a });
  }
};

const stone: HitDraw = (g, x, y, radius, p, a, e, seed) => {
  // the cracks: jagged lines out from the point of impact
  const r = radius * (0.4 + 0.6 * e);
  for (let i = 0; i < 5; i++) {
    const ang = seed + (i * Math.PI * 2) / 5;
    const mid = ang + (i % 2 ? 0.25 : -0.25);
    g.moveTo(x, y)
      .lineTo(x + Math.cos(mid) * r * 0.5, y + Math.sin(mid) * r * 0.5)
      .lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
  }
  g.stroke({ width: 9, color: INK, alpha: a, join: 'bevel' });
  g.circle(x, y, r * 0.3).fill({ color: DUST, alpha: a * 0.6 });
  // the rubble: rocks thrown up and falling back
  for (let i = 0; i < 6; i++) {
    const ang = -seed + (i * Math.PI) / 3;
    const d = radius * (0.25 + 0.6 * easeOut(p));
    const rx = x + Math.cos(ang) * d;
    const ry = y + Math.sin(ang) * d * 0.6 - 60 * p * (1 - p) * 2;
    const s = 9 * (1 - p * 0.4);
    g.poly([rx - s, ry, rx - s * 0.3, ry - s, rx + s, ry - s * 0.4, rx + s * 0.6, ry + s * 0.8])
      .fill({ color: CLAY, alpha: a })
      .stroke({ width: 3, color: INK, alpha: a });
  }
};

const umbra: HitDraw = (g, x, y, radius, p, a, _e, seed) => {
  // the sigil: a ring and a turning three-point mark shrinking onto its target
  const r = Math.max(24, radius) * (1.4 - 0.6 * easeOut(p));
  const turn = seed + p * 2.4;
  g.circle(x, y, r).stroke({ width: 10, color: INK, alpha: a * 0.7 });
  g.circle(x, y, r).stroke({ width: 5, color: HEX, alpha: a });
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = turn + (i * Math.PI) / 3;
    const d = i % 2 ? r * 0.3 : r * 0.85;
    pts.push(x + Math.cos(ang) * d, y + Math.sin(ang) * d);
  }
  g.poly(pts).fill({ color: HEX, alpha: a * 0.8 }).stroke({ width: 4, color: INK, alpha: a, join: 'bevel' });
  g.circle(x, y, r * 0.16).fill({ color: HEX_GLOW, alpha: a });
};

export const K2_HITS: Record<Kind2, HitDraw> = { tide, stone, umbra, ...B2_HITS };

/** How long each lasts, in seconds. */
export const K2_HIT_TIME: Record<Kind2, number> = { tide: 0.4, stone: 0.45, umbra: 0.4, ...B2_HIT_TIME };
