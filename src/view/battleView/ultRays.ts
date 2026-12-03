// The ring of rays turning slowly round a top level hero, over its golden aura and behind it: a
// baked star of tapering rays, stretched and tinted in the hero layer, not drawn afresh each frame.

import { Texture } from 'pixi.js';
import type { SpriteLayer } from '../art';
import { COLORS } from '../ui';

/** How many rays, how far out they reach (of the aura's 64), where they start (of their reach),
 *  how fast the ring turns (radians a second) and how strong it is. */
export const RAYS = { count: 12, reach: 1.4, inner: 0.5, turn: 0.25, alpha: 0.45 };

let star: Texture | undefined;

/** White tapering rays from the middle out. Made on first use. */
export function raysTexture(): Texture {
  if (star) return star;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return (star = Texture.WHITE);
  const m = size / 2;
  const r0 = m * RAYS.inner;
  const r1 = m - 1;
  const half = Math.PI / RAYS.count / 2.2;
  ctx.fillStyle = '#fff';
  for (let i = 0; i < RAYS.count; i++) {
    const a = (i * Math.PI * 2) / RAYS.count;
    ctx.beginPath();
    ctx.moveTo(m + Math.cos(a - half) * r0, m + Math.sin(a - half) * r0);
    ctx.lineTo(m + Math.cos(a) * r1, m + Math.sin(a) * r1);
    ctx.lineTo(m + Math.cos(a + half) * r0, m + Math.sin(a + half) * r0);
    ctx.closePath();
    ctx.fill();
  }
  return (star = Texture.from(c));
}

/** The rays round a hero whose aura is centred on (x, y), `r` its aura's radius, at `time`. */
export function ultRays(layer: SpriteLayer, x: number, y: number, r: number, time: number, alpha: number): void {
  if (r <= 0 || alpha <= 0) return;
  const s = layer.put(raysTexture(), x, y, 1);
  s.anchor.set(0.5);
  s.width = s.height = 2 * r * RAYS.reach;
  s.rotation = time * RAYS.turn;
  s.tint = COLORS.gold;
  s.alpha = RAYS.alpha * alpha;
}
