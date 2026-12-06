// The home screen's room (visual-polish-plan A.3): the workshop inside, not a light board wall —
// dark walnut planks, a window high on the left whose light falls across the room down to the
// floor, shelves of potion bottles along both sides and floorboards under it all. Plain fills
// only (no filters, no blend modes); the soft edges of the light are a few see-through layers.

import { Graphics } from 'pixi.js';
import { shade } from './materials';
import { LIGHT, P } from './palette';

/** Where the room's light lands: the commander stands here on the battle tab. */
export interface RoomFocus {
  x: number;
  /** The floor's top edge. */
  floor: number;
}

const PLANK = 120;
const SHELF_W = 190;
const TINTS = [P.violet, P.green, P.red, P.glassBlue, P.gold];

/** Where the floor starts and the light lands on a `w`×`h` page whose rail (if any) is `left` wide. */
export function roomFocus(w: number, h: number, left: number): RoomFocus {
  const wide = w > h;
  return { x: wide ? left + (w - left) * 0.25 : w / 2, floor: Math.round(h * (wide ? 0.8 : 0.66)) };
}

/** The workshop's room over `w`×`h`, `left` of it under the side rail. */
export function workshopRoom(w: number, h: number, left = 0): Graphics {
  const g = new Graphics();
  const f = roomFocus(w, h, left);
  planks(g, w, f.floor);
  const wide = w > h;
  // a wide page's window behind the commander, under the top bar; a tall one's high on the left
  const win = wide
    ? { x: left + (w - left) * 0.08, y: Math.round(h * 0.2), w: Math.min(300, (w - left) * 0.17), h: Math.min(380, h * 0.36) }
    : { x: left + Math.min(60, (w - left) * 0.05), y: Math.round(h * 0.1), w: Math.min(300, (w - left) * 0.24), h: Math.min(380, h * 0.3) };
  pane(g, win.x, win.y, win.w, win.h);
  const sw = Math.min(SHELF_W, (w - left) * 0.17);
  shelves(g, left + 10, sw, f.floor, h, 0);
  // a wide page's right side is all buttons: its shelves would only show in bits between them
  if (!wide) shelves(g, w - sw - 10, sw, f.floor, h, 2);
  floor(g, w, h, f.floor);
  light(g, win, f);
  // the room darker toward its top, its bottom and its sides, so the middle reads lit and the
  // buttons along the top and the bottom stand off a wall in shadow
  for (let i = 0; i < 5; i++) {
    const top = h * (0.24 - i * 0.05);
    g.rect(0, 0, w, top).fill({ color: P.shade, alpha: 0.12 });
    const bottom = h * (0.2 - i * 0.04);
    g.rect(0, h - bottom, w, bottom).fill({ color: P.shade, alpha: 0.1 });
    if (i < 4) {
      g.rect(0, 0, 40 + i * 30, h).fill({ color: P.shade, alpha: 0.07 });
      g.rect(w - 40 - i * 30, 0, 40 + i * 30, h).fill({ color: P.shade, alpha: 0.07 });
    }
  }
  return g;
}

/** The back wall: upright walnut planks, every other one a shade darker, dark seams between. */
function planks(g: Graphics, w: number, bottom: number): void {
  g.rect(0, 0, w, bottom).fill(P.woodDark);
  for (let x = 0, i = 0; x < w; x += PLANK, i++) {
    g.rect(x, 0, PLANK, bottom).fill(i % 2 ? P.woodDark : shade(P.wood, 0.82));
    // a little grain down each plank
    for (let k = 1; k < 4; k++) g.rect(x + (PLANK * k) / 4 + (i % 3) * 6 - 6, 0, 2, bottom).fill({ color: i % 2 ? P.grainDark : P.grainLight, alpha: 0.35 });
    g.rect(x, 0, 4, bottom).fill({ color: P.line, alpha: 0.6 });
  }
}

/** A tall window with an arched top: a walnut frame, four panes of sky, a brass sill. */
function pane(g: Graphics, x: number, y: number, w: number, h: number): void {
  const r = w / 2;
  const frame = 16;
  const arch = (gx: number, gy: number, gw: number, gh: number): Graphics =>
    g.moveTo(gx, gy + gw / 2).arc(gx + gw / 2, gy + gw / 2, gw / 2, Math.PI, 0).lineTo(gx + gw, gy + gh).lineTo(gx, gy + gh).closePath();
  arch(x - frame, y - frame, w + 2 * frame, h + 2 * frame).fill(P.wood).stroke({ width: 4, color: P.line });
  arch(x, y, w, h).fill(P.pane);
  // the sky lighter low down, a soft cloud
  g.rect(x, y + h * 0.55, w, h * 0.45).fill({ color: P.cream, alpha: 0.35 });
  g.ellipse(x + w * 0.62, y + r * 0.9, w * 0.22, h * 0.05).fill({ color: P.gloss, alpha: 0.5 });
  // seen from inside the room the glass is dimmer than the sky, so the page's cards stay on top
  arch(x, y, w, h).fill({ color: P.woodDark, alpha: 0.28 });
  // the muntins: one upright, two across
  g.rect(x + w / 2 - 5, y, 10, h).fill(P.woodDark);
  for (const k of [0.42, 0.72]) g.rect(x, y + h * k - 5, w, 10).fill(P.woodDark);
  arch(x, y, w, h).stroke({ width: 4, color: P.line });
  // the sill, lit along its top
  g.roundRect(x - frame - 14, y + h + frame - 4, w + 2 * frame + 28, 22, 6).fill(P.brassDark).stroke({ width: 4, color: P.line });
  g.rect(x - frame - 8, y + h + frame - 1, w + 2 * frame + 16, 5).fill(P.brassLight);
}

/** Three shelves up the side wall, `w` wide from `x`, each with a few bottles on it. */
function shelves(g: Graphics, x: number, w: number, floorY: number, h: number, seed: number): void {
  const top = h * 0.3;
  const gap = Math.min(210, (floorY - top - 40) / 3);
  for (let s = 0; s < 3; s++) {
    const y = top + gap * (s + 1);
    bottles(g, x + 14, y, w - 28, Math.min(130, gap - 30), seed + s);
    // the board, its lit top edge and its shadow on the wall under it
    g.rect(x + 6, y + 14, w - 12, 12).fill({ color: P.shade, alpha: 0.35 });
    g.rect(x, y, w, 16).fill(P.wood).stroke({ width: 3, color: P.line });
    g.rect(x + 2, y + 2, w - 4, 4).fill(P.woodLight);
    // its brackets
    for (const bx of [x + 14, x + w - 26]) g.poly([bx, y + 16, bx + 12, y + 16, bx + 12, y + 44]).fill(P.woodDark).stroke({ width: 2, color: P.line });
  }
}

/** Bottles standing on a shelf at `y`, `w` wide from `x`, at most `most` tall: round flasks, tall
 *  bottles and small vials in the potions' colours, each with a cork and a glint. */
function bottles(g: Graphics, x: number, y: number, w: number, most: number, seed: number): void {
  let bx = x + 6;
  for (let i = 0; bx < x + w - 30; i++) {
    const kind = (seed * 7 + i * 3) % 3;
    const tint = TINTS[(seed * 2 + i) % TINTS.length];
    const bh = most * (kind === 0 ? 0.62 : kind === 1 ? 0.9 : 0.48);
    const bw = kind === 0 ? bh * 0.85 : kind === 1 ? bh * 0.38 : bh * 0.5;
    if (bx + bw > x + w) break;
    const cx = bx + bw / 2;
    const neck = bw * (kind === 0 ? 0.3 : 0.5);
    const body = kind === 0 ? bh * 0.72 : bh * 0.78;
    // the glass and the potion in it
    g.rect(cx - neck / 2, y - bh, neck, bh - body + 4).fill({ color: LIGHT.face, alpha: 0.25 }).stroke({ width: 2.5, color: P.line });
    if (kind === 0) g.circle(cx, y - body / 2, body / 2).fill(shade(tint, 0.7)).stroke({ width: 3, color: P.line });
    else g.roundRect(bx, y - body, bw, body, bw * 0.25).fill(shade(tint, 0.7)).stroke({ width: 3, color: P.line });
    g.rect(cx - neck / 2 - 2, y - bh - 8, neck + 4, 10).fill(P.brassDark).stroke({ width: 2, color: P.line });
    g.roundRect(cx - bw * 0.3, y - body * 0.85, Math.max(3, bw * 0.12), body * 0.4, 3).fill({ color: P.gloss, alpha: 0.45 });
    bx += bw + 12 + ((seed + i) % 2) * 8;
  }
}

/** The floorboards from `top` down: across the room, their front edges lit, the wall's skirting on top. */
function floor(g: Graphics, w: number, h: number, top: number): void {
  g.rect(0, top, w, h - top).fill(P.wood);
  for (let y = top + 18, i = 0; y < h; y += 46, i++) {
    g.rect(0, y, w, 3).fill({ color: P.line, alpha: 0.45 });
    g.rect(0, y + 3, w, 2).fill({ color: P.woodLight, alpha: 0.35 });
    for (let x = ((i * 173) % 260) - 260; x < w; x += 260) g.rect(x, y - 43, 3, 43).fill({ color: P.line, alpha: 0.3 });
  }
  g.rect(0, top - 14, w, 18).fill(P.woodDark).stroke({ width: 3, color: P.line });
  g.rect(0, top - 12, w, 3).fill({ color: P.woodLight, alpha: 0.6 });
  g.rect(0, top + 4, w, 26).fill({ color: P.shade, alpha: 0.3 });
}

/** The window's light: a shaft from the window down across the room to a pool on the floor. */
function light(g: Graphics, win: { x: number; y: number; w: number; h: number }, f: RoomFocus): void {
  const pool = { x: f.x, y: f.floor + 50, rx: Math.max(200, win.w * 1.2), ry: 60 };
  for (let i = 0; i < 3; i++) {
    const s = 1 - i * 0.22;
    g.poly([
      win.x + win.w * 0.1, win.y + win.h * 0.2,
      win.x + win.w * (0.9 - i * 0.1), win.y + win.h * 0.1,
      pool.x + pool.rx * s, pool.y,
      pool.x - pool.rx * s * 0.8, pool.y,
    ]).fill({ color: P.sunlight, alpha: 0.05 });
    g.ellipse(pool.x, pool.y, pool.rx * s, pool.ry * s).fill({ color: P.sunlight, alpha: 0.08 });
  }
  g.arc(win.x + win.w / 2, win.y + win.w / 2, win.w / 2 + 30, Math.PI, 0).fill({ color: P.sunlight, alpha: 0.06 });
}
