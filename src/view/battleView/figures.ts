// The heroes of a cell as the battle draws them: the small figures of a level 1-3 cell, the one
// big hero of the top level in its golden aura and ring of rays, and how each figure is moving.

import type { Graphics, Sprite, Texture } from 'pixi.js';
import { BALANCE, type HeroKind } from '../../sim/types';
import { figureTexture, potionLook, ultimateTexture, type SpriteLayer } from '../art';
import { popScale, recoil, type PotionLayer } from '../potion';
import { aside } from '../landView';
import { drawHero } from '../shapes';
import { COLORS } from '../ui';
import { footShadow } from './footShadow';
import { ultRays } from './ultRays';
import { twinkleAt, twinkleTexture, ULT_SHINE, ultTwinkle } from '../potionTwinkle';

/** Where the figures of a level 1-3 cell stand, back to front, and how tall they are. */
export const FIGURES: { spots: [number, number][]; height: number }[] = [
  { spots: [[0, 0]], height: 92 },
  { spots: [[-28, -5], [28, 5]], height: 80 },
  { spots: [[0, -22], [-30, 8], [30, 8]], height: 74 },
];
/** The figure standing behind the others of its cell (the first spot of two or three) is drawn
 *  this much smaller, and a little darker (PotionPose.back), so the cell has depth. */
export const BACK_SIZE = 0.92;
const ULTIMATE_HEIGHT = 150;
/** Wide ultimates (arms spread out) are drawn shorter so they stay inside their cell. */
const ULTIMATE_WIDTH = 155;

/** How a figure is moving: drawing back to throw (0-1), seconds since it threw, since it appeared. */
export interface FigureAnim {
  wind: number;
  since: number;
  pop: number;
  /** It appeared out of a merge (see PotionPose). */
  fused?: boolean;
  /** Diving into another potion: a fixed tilt, mark out. */
  tilt?: number;
  /** Squash (above 0) or stretch (below 0), and an extra turn, as a merge lands in it. */
  squash?: number;
  spin?: number;
  /** -1 to 1: which way (left or right on the screen) it throws, so it leans that way. */
  aim?: number;
  /** 0-1: how many foes are at the wall; the battle is won (see PotionPose). */
  fear?: number;
  won?: boolean;
}
export const STILL: FigureAnim = { wind: 0, since: Infinity, pop: Infinity };

/** The heroes of one cell centred on (x, y) at `time` seconds into the battle: levels 1-3 show
 *  that many small figures, the top level one big hero in a golden aura. */
export function drawCell(time: number, under: Graphics, over: Graphics, layer: SpriteLayer, potions: PotionLayer, kind: HeroKind, star: number, x: number, y: number, size: number, alpha: number, phase: number, dim = false, anim: (i: number) => FigureAnim = () => STILL): void {
  // feet and spots are offsets on the screen, below and beside the cell's middle (see aside); the
  // point aside gives is filled in again on its next call, so each is read at once
  if (star >= BALANCE.maxStar) {
    const a = anim(0);
    if (a.pop < 0) return;
    const grow = popScale(a.pop);
    const pulse = 0.8 + 0.2 * Math.sin(time * 4 + phase);
    const glow = aside(x, y, 0, -10 * size);
    const gx = glow.x;
    const gy = glow.y;
    under.circle(gx, gy, 64 * size * pulse * grow).fill({ color: COLORS.gold, alpha: 0.5 * alpha });
    under.circle(gx, gy, 46 * size * grow).fill({ color: 0xfff3c0, alpha: 0.5 * alpha });
    const tex = ultimateTexture(kind);
    // a dimmed one steps back without its rays
    if (tex && !dim) ultRays(layer, gx, gy, 64 * size * grow, time + phase, alpha);
    const h = tex ? Math.min(ULTIMATE_HEIGHT, (ULTIMATE_WIDTH * tex.height) / tex.width) : ULTIMATE_HEIGHT;
    const f = aside(x, y, 0, 50 * size);
    const hero = figure(time, over, layer, tex, kind, f.x, f.y, h * size, alpha, phase, dim, a);
    const at = ULT_SHINE[kind];
    // a glint now and then on its glass, over it; none while it is dimmed, see-through or diving,
    // as on the bottles
    if (hero && at && !dim && alpha === 1 && a.tilt === undefined && twinkleAt(time, phase) > 0) ultTwinkle(layer.put(twinkleTexture(), 0, 0, 1), hero, at, time, phase);
    return;
  }
  const { spots, height } = FIGURES[star - 1];
  const look = potionLook(kind);
  spots.forEach(([dx, dy], i) => {
    const a = anim(i);
    // still fusing
    if (a.pop < 0) return;
    const { x: fx, y: ff } = aside(x, y, dx * size, (50 + dy) * size);
    if (!look) {
      figure(time, over, layer, figureTexture(kind), kind, fx, ff, height * size, alpha, phase + i, dim, a);
      return;
    }
    const back = i === 0 && spots.length > 1;
    const h = height * size * 1.05 * (back ? BACK_SIZE : 1);
    const bh = h * (look.size ?? 1);
    footShadow(layer, fx, ff, ((bh * look.body.width) / look.body.height) * popScale(a.pop), alpha);
    potions.put(look, { x: fx, feet: ff, height: h, alpha, dim, phase: phase + i, time, back, ...a });
  });
}

/** One figure with its feet on (x, feet): its art if there is any, else the placeholder shape.
 *  Breathes gently. */
function figure(time: number, over: Graphics, layer: SpriteLayer, tex: Texture | undefined, kind: HeroKind, x: number, feet: number, height: number, alpha: number, phase: number, dim: boolean, anim: FigureAnim = STILL): Sprite | undefined {
  if (!tex) {
    drawHero(over, kind, x, feet - height * 0.42, height * 0.4, dim ? alpha * 0.35 : alpha);
    return undefined;
  }
  // narrow art stands a little taller, so it does not look smaller than its neighbours
  const h = height * Math.max(1, (0.85 * tex.height) / tex.width);
  const grow = popScale(anim.pop);
  footShadow(layer, x, feet, ((h * tex.width) / tex.height) * grow, alpha);
  const s = layer.put(tex, x, feet, h);
  s.alpha = alpha;
  if (dim) s.tint = 0x5a5a5a;
  // breathes; squashes as it draws back, stretches as it throws, pops in when it appears
  const r = recoil(anim.since);
  const sq = anim.squash ?? 0;
  s.scale.x *= grow * (1 + sq) * (1 + anim.wind * 0.06 - r * 0.06);
  s.scale.y *= grow * (1 - sq) * (1 + Math.sin(time * 3 + phase) * 0.025 - anim.wind * 0.08 + r * 0.1);
  s.rotation = (anim.tilt ?? 0) + (anim.spin ?? 0) + (anim.aim ?? 0) * 0.14 * (r + anim.wind * 0.4);
  return s;
}
