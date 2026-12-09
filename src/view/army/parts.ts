// The army's parts that the enemy art does not draw (ref/design/s16-enemies-goals.md, 四): the
// mound a mole pushes along under the road, the tortoise's riveted shield and its bar, the supply
// cart with its bar and the clockwork beacon with its own, over the field. The cart and the beacon
// are their art once it is in (the LATER batch), drawn in code until then.

import type { Graphics } from 'pixi.js';
import type { EnemyKind } from '../../sim/types';
import { enemyTexture } from '../art';
import { COLORS, HERO_COLORS } from '../ui';
import { drawUpright } from '../landView';

const EDGE = 0x0a1320;
const EARTH = 0x7a5a3a;
const COPPER = 0xa8642a;
const BRASS = 0xc9a24a;

/** A bar `w` wide centred on x with its top at `top`, `frac` full. */
export function bar(g: Graphics, x: number, top: number, w: number, frac: number, color: number, h = 12): void {
  g.roundRect(x - w / 2 - 3, top - 3, w + 6, h + 6, 5).fill(EDGE);
  g.rect(x - w / 2, top, w, h).fill(COLORS.hpBack);
  g.rect(x - w / 2, top, w * Math.max(0, Math.min(1, frac)), h).fill(color);
}

/** The mound of a mole `r` in radius under the road at (x, y), its furrow behind it. */
export function mound(g: Graphics, x: number, y: number, r: number, now: number): void {
  g.rect(x - r * 0.35, y - r * 3, r * 0.7, r * 3).fill({ color: EARTH, alpha: 0.28 });
  g.ellipse(x, y, r * 1.1, r * 0.62).fill(EARTH).stroke({ width: 4, color: 0x4a3420 });
  // the clods on top shiver as the drill turns under them
  const jig = Math.sin(now * 30) * 2;
  g.circle(x - r * 0.4 + jig, y - r * 0.15, r * 0.2).circle(x + r * 0.35 - jig, y + r * 0.05, r * 0.16).fill(0x5a4028);
}

/** A tortoise's shield on its front (toward the wall), `frac` of it left. */
export function plateFront(g: Graphics, x: number, y: number, r: number, frac: number): void {
  const cy = y + r * 0.55;
  g.ellipse(x, cy, r * 0.95, r * 0.5).fill({ color: 0xe8dcb8, alpha: 0.92 }).stroke({ width: 5, color: 0x55636e });
  // the gear on its face, and the rivets round it
  g.circle(x, cy, r * 0.2).stroke({ width: 4, color: 0x8a7a52 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.circle(x + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.36, 3.5).fill(0x55636e);
  }
  // the cracks come as it wears
  if (frac < 0.66) g.moveTo(x - r * 0.5, cy - r * 0.2).lineTo(x - r * 0.15, cy + r * 0.05).lineTo(x - r * 0.3, cy + r * 0.3);
  if (frac < 0.33) g.moveTo(x + r * 0.55, cy - r * 0.15).lineTo(x + r * 0.2, cy).lineTo(x + r * 0.4, cy + r * 0.32);
  if (frac < 0.66) g.stroke({ width: 3, color: 0x3a3a40 });
}

/** How tall the cart's art stands, and the beacon's for each of its radius. */
export const CART_HEIGHT = 180;
const BEACON_HEIGHT = 3;
/** A whole fill, for a picture drawn after a see-through one (Graphics.texture keeps its alpha). */
const SOLID = { color: 0xffffff, alpha: 1 };

const BOTTLES = [HERO_COLORS.fire, HERO_COLORS.ice, HERO_COLORS.poison, HERO_COLORS.arcane, HERO_COLORS.lightning];

/** The supply cart at (x, y), its wheels turned by how far it has come (`rolled`, world units). */
export function cart(g: Graphics, x: number, y: number, rolled: number): void {
  // the cart is no enemy, but its art goes by the enemies' names: enemy_cart, enemy_cart_side
  const art = enemyTexture('cart' as EnemyKind);
  drawUpright(g, x, y, (ox, oy) => {
    g.ellipse(ox, oy + 40, 105, 26).fill({ color: 0x000000, alpha: 0.3 });
    if (art) {
      // it jolts a little as the wheels turn
      const h = CART_HEIGHT + Math.abs(Math.sin(rolled / 20)) * 3;
      const w = (h * art.width) / art.height;
      // texture() takes the last fill's alpha (the shadow's): whole again first
      g.setFillStyle(SOLID).texture(art, 0xffffff, ox - w / 2, oy + 50 - h, w, h);
      return;
    }
    // the shafts, the bed and the rack of bottles on it
    g.rect(ox - 8, oy + 18, 16, 70).fill(0x6a4424);
    g.roundRect(ox - 90, oy - 30, 180, 58, 10).fill(0x9a6a3a).stroke({ width: 6, color: EDGE });
    g.rect(ox - 84, oy - 18, 168, 6).fill(0x7a5030);
    BOTTLES.forEach((c, i) => {
      const bx = ox - 64 + i * 32;
      g.roundRect(bx - 11, oy - 70, 22, 40, 8).fill(c).stroke({ width: 3, color: EDGE });
      g.rect(bx - 5, oy - 80, 10, 12).fill(0xd8c08a).stroke({ width: 2, color: EDGE });
    });
    for (const side of [-1, 1]) {
      const wx = ox + side * 96;
      g.circle(wx, oy + 14, 34).fill(0x5a3a1e).stroke({ width: 6, color: BRASS });
      const a = rolled / 34;
      for (let k = 0; k < 3; k++) {
        const s = a + (k * Math.PI) / 3;
        g.moveTo(wx - Math.cos(s) * 28, oy + 14 - Math.sin(s) * 28).lineTo(wx + Math.cos(s) * 28, oy + 14 + Math.sin(s) * 28);
      }
      g.stroke({ width: 4, color: BRASS });
      g.circle(wx, oy + 14, 7).fill(BRASS);
    }
  });
}

/** The beacon `r` in radius standing at (x, y): its key turns, faster as `wind` (0-1) nears the
 *  next pulse, and its lamp glows. */
export function beacon(g: Graphics, x: number, y: number, r: number, now: number, wind: number): void {
  drawUpright(g, x, y, (ox, oy) => {
    const feet = oy + r * 0.55;
    const h = r * 2.6;
    g.ellipse(ox, feet, r * 1.1, r * 0.4).fill({ color: 0x000000, alpha: 0.35 });
    const art = enemyTexture('beacon');
    if (art) {
      const ah = r * BEACON_HEIGHT;
      const aw = (ah * art.width) / art.height;
      g.setFillStyle(SOLID).texture(art, 0xffffff, ox - aw / 2, feet + r * 0.1 - ah, aw, ah);
      // the lamp on top glows, faster as the next pulse nears
      const glow = 0.5 + 0.5 * Math.sin(now * (3 + 9 * wind));
      g.circle(ox, feet + r * 0.1 - ah * 0.89, r * (0.3 + 0.12 * glow)).fill({ color: 0xff3a2a, alpha: 0.2 + 0.3 * glow });
      return;
    }
    // four riveted feet, the round tower and its bands
    for (const dx of [-0.85, -0.3, 0.3, 0.85]) g.roundRect(ox + dx * r - 14, feet - 26, 28, 30, 6).fill(0x4a2a16).stroke({ width: 4, color: EDGE });
    g.roundRect(ox - r * 0.55, feet - h, r * 1.1, h - 16, 18).fill(COPPER).stroke({ width: 7, color: EDGE });
    for (const k of [0.3, 0.62]) g.rect(ox - r * 0.55, feet - h * k - 7, r * 1.1, 14).fill(BRASS);
    // the red lamp
    const glow = 0.5 + 0.5 * Math.sin(now * 4);
    g.circle(ox, feet - h * 0.78, r * (0.28 + 0.06 * glow)).fill({ color: 0xff3a2a, alpha: 0.25 + 0.2 * glow });
    g.circle(ox, feet - h * 0.78, r * 0.16).fill(0xff3a2a).stroke({ width: 4, color: EDGE });
    // the key on top, its bow turned edge-on as it winds
    const turn = Math.cos(now * (2 + 6 * wind));
    const top = feet - h - 10;
    g.rect(ox - 8, top - 40, 16, 44).fill(BRASS).stroke({ width: 4, color: EDGE });
    g.ellipse(ox, top - 66, Math.max(6, Math.abs(turn) * 46), 26).fill(BRASS).stroke({ width: 5, color: EDGE });
  });
}
