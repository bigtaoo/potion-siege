// The bright line where a potion's liquid meets the air inside its glass. The rest of the glass
// (its outline, the arc of light upper left, the dark reflection lower right, the glow inside the
// liquid) is baked into the bottle art (tools/glass_potions.py); this line is drawn over it
// because it moves: the liquid keeps level as the bottle sways, and sloshes when it throws.

import { Sprite, Texture } from 'pixi.js';
import type { Rig } from './rig/rig';

/** Where the liquid's surface is, as fractions of the bottle art: its middle (`x`, `y`) and its
 *  half width. `on`: the part of the rig it rides (the bulb unless the liquid fills the neck). */
export interface Surface {
  x: number;
  y: number;
  half: number;
  on?: 'neck';
}

/** How tall the line is for its width. */
const THICK = 0.17;

/** A thin crescent, the front edge of the surface seen a little from above, thinning to its ends.
 *  White, tinted to the kind's lightest glow. Made on first use. */
let crescent: Texture | undefined;

export function crescentTexture(): Texture {
  if (crescent) return crescent;
  const w = 128;
  const h = Math.round(w * THICK);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return (crescent = Texture.WHITE);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(w / 2, 0, w / 2 - 1, h - 1, 0, 0, Math.PI);
  ctx.fill();
  // cut away all but the lower rim: what is left is thickest in the middle
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.ellipse(w / 2, -h * 0.28, w / 2 - 2, h - 1, 0, 0, Math.PI);
  ctx.fill();
  return (crescent = Texture.from(c));
}

const carried = { x: 0, y: 0 };

/** What the liquid is doing this frame: `t` the potion's clock, `w` how far it is drawn back for
 *  a throw, `r` how hard it is recoiling from one, `turn` the figure's own turn in radians (the
 *  liquid keeps level against it) and `flip` -1 while it is mirrored mid-twirl. */
export interface Slosh {
  t: number;
  w: number;
  r: number;
  turn: number;
  flip: number;
}

/**
 * Lays the line on a bottle `bh` tall standing `lift` above the figure's origin, its art `art`
 * pixels wide and tall: carried by `rig`'s bulb (or neck) as it bends, or straight off the one
 * picture when there is no rig.
 */
export function laySurface(s: Sprite, surface: Surface, rig: Rig | undefined, art: { width: number; height: number }, bh: number, lift: number, glow: number, m: Slosh): void {
  const kp = bh / art.height;
  let x: number;
  let y: number;
  if (rig) {
    rig.carry(rig.need(surface.on ?? 'bulb'), surface.x * rig.width, surface.y * rig.height, carried);
    x = carried.x * kp;
    y = carried.y * kp - lift;
  } else {
    x = (surface.x - 0.5) * art.width * kp;
    y = (surface.y - 1) * bh - lift;
  }
  // it rocks after a throw and a little as it is drawn back, settling as the recoil dies away
  const wave = Math.sin(m.t * 6.3) * (0.04 + 0.3 * m.r + 0.1 * m.w);
  s.texture = crescentTexture();
  s.anchor.set(0.5, 0);
  s.position.set(x, y + Math.sin(m.t * 6.3 + 1.2) * bh * (0.004 + 0.02 * m.r));
  s.width = 2 * surface.half * art.width * kp;
  s.height = s.width * THICK;
  s.rotation = -m.turn * m.flip * 0.85 + wave;
  s.tint = glow;
  s.alpha = 0.8;
}
