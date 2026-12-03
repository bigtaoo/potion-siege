// The shadow a hero casts on the slab it stands on: a flat ellipse a little down and right of its
// feet, away from the light (upper left). A baked disc stretched and tinted in the hero layer, as
// the enemies' shadows are (enemyMarks.ts), not an ellipse drawn afresh every frame.

import { Texture } from 'pixi.js';
import type { SpriteLayer } from '../art';
import { aside, isLand } from '../landView';

/** Warm dark brown, never black or purple. */
export const SHADOW = 0x1a120c;
/** How dark a shadow is on a wall-top slab: the heroes all stand on one. */
export const SHADOW_ALPHA = 0.22;

/** A white disc, stretched and tinted into each shadow. Made on first use. */
let disc: Texture | undefined;

function discTexture(): Texture {
  if (disc) return disc;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return (disc = Texture.WHITE);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
  ctx.fill();
  return (disc = Texture.from(c));
}

/** The shadow under a figure `w` wide (as shown) with its feet on (x, feet), into `layer` under
 *  the figure: 0.7 of its width, flat, set off 0.06 of its width away from the light. */
export function footShadow(layer: SpriteLayer, x: number, feet: number, w: number, alpha: number): void {
  if (w <= 0 || alpha <= 0) return;
  const sw = 0.7 * w;
  // down and right on the screen, along the light
  const at = aside(x, feet, 0.036 * w, 0.048 * w);
  const s = layer.put(discTexture(), at.x, at.y, 1);
  s.anchor.set(0.5);
  s.width = sw;
  s.height = sw * 0.22;
  // the field lies on its side on a wide screen: the shadow stays flat on the screen
  s.rotation = isLand() ? -Math.PI / 2 : 0;
  s.tint = SHADOW;
  s.alpha = SHADOW_ALPHA * alpha;
}
