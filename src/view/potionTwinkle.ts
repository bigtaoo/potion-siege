// A glint of light that now and then twinkles on a potion's glass: a small four-pointed star that
// opens and closes on the window of light baked into its picture (tools/glass_potions.py), each
// figure to its own beat. A baked star, placed and scaled; not drawn afresh each frame.

import { type Sprite, Texture } from 'pixi.js';
import type { HeroKind } from '../sim/types';
import type { Rig } from './rig/rig';

/** How often a figure twinkles (seconds), how long one lasts, how big it opens (of the bottle's
 *  height) and how bright. */
export const TWINKLE = { every: 3.4, life: 0.5, size: 0.36, alpha: 0.95 };

/** Warm white, as the window of light it sits on. */
export const TWINKLE_TINT = 0xfffdf4;

/** Where the window of light is on each kind's bottle and on its ultimate, as fractions of the
 *  picture, as tools/glass_potions.py lays them (the bottles' on the bulb). */
export const SHINE: Record<HeroKind, { x: number; y: number }> = {
  arcane: { x: 0.23, y: 0.694 },
  fire: { x: 0.311, y: 0.44 },
  ice: { x: 0.334, y: 0.437 },
  light: { x: 0.29, y: 0.34 },
  lightning: { x: 0.373, y: 0.227 },
  metal: { x: 0.21, y: 0.443 },
  poison: { x: 0.216, y: 0.269 },
  vine: { x: 0.147, y: 0.604 },
  wind: { x: 0.313, y: 0.464 },
};
/** The ultimates': none on the barrel and the clay pot, which are no glass. */
export const ULT_SHINE: Partial<Record<HeroKind, { x: number; y: number }>> = {
  arcane: { x: 0.349, y: 0.282 },
  fire: { x: 0.364, y: 0.633 },
  ice: { x: 0.392, y: 0.407 },
  light: { x: 0.419, y: 0.403 },
  lightning: { x: 0.38, y: 0.404 },
  metal: { x: 0.379, y: 0.401 },
  wind: { x: 0.402, y: 0.369 },
};

let star: Texture | undefined;

/** A white four-pointed star, its long points up and down, with a round heart. Made on first use. */
export function twinkleTexture(): Texture {
  if (star) return star;
  // no page to draw on (the tests, in node): a plain square stands in
  if (typeof document === 'undefined') return Texture.WHITE;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return (star = Texture.WHITE);
  const m = size / 2;
  ctx.fillStyle = '#fff';
  // the points curve in between them, as a glint does
  const point = (rx: number, ry: number) => {
    ctx.beginPath();
    ctx.moveTo(m, m - ry);
    ctx.quadraticCurveTo(m, m, m + rx, m);
    ctx.quadraticCurveTo(m, m, m, m + ry);
    ctx.quadraticCurveTo(m, m, m - rx, m);
    ctx.quadraticCurveTo(m, m, m, m - ry);
    ctx.fill();
  };
  point(m * 0.62, m - 1);
  ctx.beginPath();
  ctx.arc(m, m, m * 0.13, 0, Math.PI * 2);
  ctx.fill();
  return (star = Texture.from(c));
}

/** How open a figure's twinkle is at `t` seconds, 0 to 1 and back, its beat set by `phase`; 0
 *  between twinkles. */
export function twinkleAt(t: number, phase: number): number {
  const u = ((((t + phase * 1.37) % TWINKLE.every) + TWINKLE.every) % TWINKLE.every) / TWINKLE.life;
  return u < 1 ? Math.sin(u * Math.PI) : 0;
}

const carried = { x: 0, y: 0 };

/**
 * Lays the twinkle on a bottle `bh` tall standing `lift` above the figure's origin, its art `art`
 * pixels wide and tall, carried by `rig`'s bulb as it bends, or straight off the one picture
 * when there is no rig. Hidden between twinkles.
 */
export function layTwinkle(s: Sprite, at: { x: number; y: number }, rig: Rig | undefined, art: { width: number; height: number }, bh: number, lift: number, t: number, phase: number): void {
  const open = twinkleAt(t, phase);
  s.visible = open > 0;
  if (!s.visible) return;
  const kp = bh / art.height;
  if (rig) {
    rig.carry(rig.need('bulb'), at.x * rig.width, at.y * rig.height, carried);
    s.position.set(carried.x * kp, carried.y * kp - lift);
  } else s.position.set((at.x - 0.5) * art.width * kp, (at.y - 1) * bh - lift);
  starOn(s, bh * TWINKLE.size * open, open, 1);
}

/** The twinkle on an ultimate's sprite `hero` (anchored at its feet, as SpriteLayer.put leaves
 *  it): where its window of light is, turned and scaled with it. */
export function ultTwinkle(s: Sprite, hero: Sprite, at: { x: number; y: number }, t: number, phase: number): boolean {
  const open = twinkleAt(t, phase);
  if (open <= 0) return false;
  const tex = hero.texture;
  const lx = (at.x - 0.5) * tex.width * hero.scale.x;
  const ly = (at.y - 1) * tex.height * hero.scale.y;
  const c = Math.cos(hero.rotation);
  const n = Math.sin(hero.rotation);
  s.position.set(hero.x + lx * c - ly * n, hero.y + lx * n + ly * c);
  starOn(s, tex.height * hero.scale.y * TWINKLE.size * 0.6 * open, open, hero.alpha);
  return true;
}

function starOn(s: Sprite, h: number, open: number, alpha: number): void {
  s.texture = twinkleTexture();
  s.anchor.set(0.5);
  s.width = s.height = h;
  // it turns a little as it opens and closes
  s.rotation = (1 - open) * 0.5;
  s.tint = TWINKLE_TINT;
  s.alpha = TWINKLE.alpha * open * alpha;
}
