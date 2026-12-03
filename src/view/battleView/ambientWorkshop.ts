// The alchemy workshop behind the wall on a turned field, where the floor is a strip down the
// screen's left: dark wooden boards over the light ones, a shelf of jars and bottles and a few
// candles up top, a cauldron on its fire down below, bubbling, and the candles' flames and the
// fire flickering. It is drawn as the screen shows it (its layers are turned back against the
// view), once, and only its flames, glows and bubbles move: a few sprites a frame, held still at
// the governor's lowest level or for a player who asked for less motion. On an upright field the
// floor stays the light workshop floor and this is hidden.

import { Container, Graphics, Sprite } from 'pixi.js';
import { isLand } from '../landView';
import { reducedMotion } from '../media';
import { DESIGN_H, DESIGN_W } from '../viewport';
import { hash } from './ambient';
import { softDot } from './lightingBake';

/** Screen x (design units from the board's left) where the wall's inner face meets the floor. */
const FLOOR_X = DESIGN_H - 1672;
const PLANK = 46;
const WOOD = [0x3d2b20, 0x352519, 0x413022];
const SEAM = 0x1f150e;
const LINE = 0x1a120c;
const FRAME = 0x5a3e2a;
const LIT = 0xf2dcb0;
const FLAME = 0xffb04a;
/** The cauldron: its centre and radius on the screen. */
const POT = { x: 130, y: 960, r: 62 };
const BUBBLES = 6;
const BUBBLE_LIFE = 1.4;

/** A flame and the light pool round it: where, how big, how fast it flickers. */
interface Flame {
  x: number;
  y: number;
  size: number;
  pool: number;
}

/** The workshop as laid out on the screen: two candle groups and the fire under the cauldron. */
const FLAMES: Flame[] = [
  { x: 64, y: 298, size: 16, pool: 120 },
  { x: 92, y: 314, size: 14, pool: 0 },
  { x: 120, y: 302, size: 15, pool: 0 },
  { x: 214, y: 836, size: 15, pool: 110 },
  { x: POT.x - 16, y: POT.y + 58, size: 30, pool: 260 },
  { x: POT.x + 14, y: POT.y + 62, size: 26, pool: 0 },
];

export class Workshop {
  /** The boards and the props, drawn once. */
  readonly g = new Graphics();
  /** The flames, their light and the bubbles. */
  readonly lit = new Container();
  private readonly flames: Sprite[] = [];
  private readonly pools: Sprite[] = [];
  private readonly bubbles: Sprite[] = [];
  private bottom = -1;
  private drawn = false;
  private time = 0;

  constructor() {
    this.g.label = 'workshop';
    this.lit.label = 'workshopLit';
    // drawn as the screen shows it: turned back against a turned view, so a point (x, y) here
    // lands on the screen at (x, y)
    for (const c of [this.g, this.lit]) {
      c.rotation = -Math.PI / 2;
      c.position.set(0, DESIGN_H);
      c.visible = false;
    }
    const dot = softDot();
    for (const f of FLAMES) {
      if (f.pool > 0) this.pools.push(this.sprite(dot, f.x, f.y, f.pool, 0xff9a3c));
    }
    for (const f of FLAMES) this.flames.push(this.sprite(dot, f.x, f.y - f.size * 0.6, f.size, FLAME));
    for (let i = 0; i < BUBBLES; i++) this.bubbles.push(this.sprite(dot, POT.x, POT.y, 10, 0xb8f5a0));
  }

  /** The floor reaches `bottom` past the board's end. */
  reach(bottom: number): void {
    if (bottom === this.bottom) return;
    this.bottom = bottom;
    this.drawn = false;
  }

  update(dt: number, level: number): void {
    const land = isLand();
    this.g.visible = this.lit.visible = land;
    if (!land) return;
    if (!this.drawn) this.draw();
    const still = level === 0 || reducedMotion();
    const t = still ? this.time : (this.time += dt);
    let p = 0;
    FLAMES.forEach((f, i) => {
      const flick = still ? 1 : 0.82 + 0.12 * Math.sin(t * 9 + i * 2.3) + 0.06 * Math.sin(t * 23 + i * 5.1);
      const s = this.flames[i];
      s.width = f.size * (1.1 + 0.1 * flick);
      s.height = f.size * 2 * flick;
      if (f.pool > 0) this.pools[p++].alpha = 0.24 * flick;
    });
    this.bubbles.forEach((s, i) => {
      s.visible = !still;
      if (still) return;
      const age = (t / BUBBLE_LIFE + i / BUBBLES + hash(i) * 0.2) % 1;
      const round = Math.floor(t / BUBBLE_LIFE + i / BUBBLES);
      s.position.set(POT.x + (hash(i * 7 + round) - 0.5) * POT.r * 1.1, POT.y - 28 - age * 26);
      const d = 6 + 9 * age;
      s.width = s.height = d;
      s.alpha = 0.8 * (1 - age);
    });
  }

  private sprite(tex: Sprite['texture'], x: number, y: number, d: number, tint: number): Sprite {
    const s = new Sprite(tex);
    s.anchor.set(0.5);
    s.position.set(x, y);
    s.width = s.height = d;
    s.tint = tint;
    return this.lit.addChild(s);
  }

  private draw(): void {
    this.drawn = true;
    const g = this.g.clear();
    boards(g, -Math.max(0, this.bottom) - 40);
    shelf(g, 36, 34, 190, 210);
    for (const [k, f] of FLAMES.slice(0, 4).entries()) candle(g, f.x, f.y, 34 + hash(k + 3) * 22);
    cauldron(g);
  }
}

/** Dark boards from screen x `x0` to the wall, running down the screen, with the wall's shadow. */
function boards(g: Graphics, x0: number): void {
  for (let x = FLOOR_X, k = 0; x > x0; x -= PLANK, k++) {
    g.rect(x - PLANK, 0, PLANK, DESIGN_W).fill(WOOD[k % 3]);
    g.moveTo(x, 0).lineTo(x, DESIGN_W).stroke({ width: 2, color: SEAM });
    for (let y = -hash(k + 9) * 260; y < DESIGN_W; y += 220 + hash(k * 13 + y) * 200) {
      g.moveTo(x - PLANK, y).lineTo(x, y).stroke({ width: 2, color: SEAM });
      // grain, lit a touch on its top-left side
      g.moveTo(x - PLANK + 10, y + 60).lineTo(x - PLANK + 10, y + 130).stroke({ width: 1.5, color: LIT, alpha: 0.05 });
    }
  }
  g.rect(FLOOR_X - 30, 0, 30, DESIGN_W).fill({ color: 0x000000, alpha: 0.22 });
  g.rect(FLOOR_X - 12, 0, 12, DESIGN_W).fill({ color: 0x000000, alpha: 0.18 });
}

/** A shelf `w` x `h` at (x, y): a frame, two boards, jars, bottles and books on them. */
function shelf(g: Graphics, x: number, y: number, w: number, h: number): void {
  g.rect(x + 6, y + 6, w, h).fill({ color: 0x000000, alpha: 0.3 });
  g.rect(x, y, w, h).fill(0x2a1d15).stroke({ width: 3, color: LINE });
  const rows = [y + 74, y + 142, y + h - 8];
  const colors = [0x6fd36a, 0x5aa9e6, 0xe5484d, 0xb07ee8, 0xf2c14e, 0x4fc7b0];
  rows.forEach((by, r) => {
    let bx = x + 12;
    for (let k = 0; bx < x + w - 24; k++) {
      const n = hash(r * 11 + k);
      if (n < 0.25) bx += 10;
      else if (n < 0.5) bx += books(g, bx, by);
      else bx += bottle(g, bx, by, colors[(r * 3 + k) % colors.length], n);
    }
    g.rect(x, by, w, 8).fill(FRAME).stroke({ width: 2, color: LINE });
    g.rect(x + 2, by + 1, w - 4, 2).fill({ color: LIT, alpha: 0.25 });
  });
  // the frame's lit left edge and top
  g.rect(x, y, 6, h).fill(FRAME).rect(x, y, w, 6).fill(FRAME);
  g.rect(x + 1, y + 1, 2, h - 2).fill({ color: LIT, alpha: 0.3 });
  g.rect(x + w - 6, y, 6, h).fill(0x3e2a1c);
}

/** A potion bottle or jar of `color` standing on a board at `by`; returns its width. */
function bottle(g: Graphics, x: number, by: number, color: number, n: number): number {
  const jar = n > 0.8;
  const w = jar ? 26 : 18;
  const h = jar ? 30 : 40;
  if (!jar) g.rect(x + 6, by - h - 8, 6, 10).fill(0xcfc2a8).stroke({ width: 1.5, color: LINE });
  g.roundRect(x, by - h, w, h, jar ? 5 : 8).fill(color).stroke({ width: 2, color: LINE });
  g.roundRect(x + 3, by - h + 5, 4, h * 0.5, 2).fill({ color: 0xffffff, alpha: 0.45 });
  if (jar) g.rect(x - 1, by - h - 5, w + 2, 6).fill(0x8a6a48).stroke({ width: 1.5, color: LINE });
  return w + 8;
}

/** A small stack of books leaning on a board at `by`; returns its width. */
function books(g: Graphics, x: number, by: number): number {
  const cols = [0x7a3b2e, 0x2f4a6b, 0x5b6b3a];
  cols.forEach((c, k) => {
    g.rect(x + k * 11, by - 44 + k * 4, 10, 44 - k * 4).fill(c).stroke({ width: 1.5, color: LINE });
    g.rect(x + k * 11 + 2, by - 36 + k * 4, 6, 2).fill({ color: 0xf2c14e, alpha: 0.7 });
  });
  return 40;
}

/** A candle `h` tall whose wick is at (x, y), in a brass dish. */
function candle(g: Graphics, x: number, y: number, h: number): void {
  g.ellipse(x + 3, y + h + 8, 18, 6).fill({ color: 0x000000, alpha: 0.3 });
  g.ellipse(x, y + h + 6, 16, 6).fill(0xb8863a).stroke({ width: 2, color: LINE });
  g.roundRect(x - 6, y + 6, 12, h, 3).fill(0xe9dcc0).stroke({ width: 2, color: LINE });
  g.rect(x - 4, y + 9, 3, h - 8).fill({ color: 0xffffff, alpha: 0.5 });
  g.moveTo(x, y + 7).lineTo(x, y + 1).stroke({ width: 2, color: LINE });
}

/** The cauldron on three legs over a log fire, full of a green brew. */
function cauldron(g: Graphics): void {
  const { x, y, r } = POT;
  g.ellipse(x + 10, y + 70, r * 1.1, 18).fill({ color: 0x000000, alpha: 0.32 });
  // the logs
  for (const [dx, a] of [[-20, 0.3], [18, -0.3]] as const) {
    g.save().translateTransform(x + dx, y + 74).rotateTransform(a);
    g.roundRect(-34, -7, 68, 14, 7).fill(0x5a3a22).stroke({ width: 2, color: LINE });
    g.restore();
  }
  for (const dx of [-0.7, 0, 0.7]) g.rect(x + dx * r - 5, y + 20, 10, 46).fill(0x2a2a30).stroke({ width: 2, color: LINE });
  g.circle(x, y, r).fill(0x2d2c33).stroke({ width: 3, color: LINE });
  // lit from the top left
  g.moveTo(x + Math.cos(Math.PI * 0.95) * (r - 8), y + Math.sin(Math.PI * 0.95) * (r - 8)).arc(x, y, r - 8, Math.PI * 0.95, Math.PI * 1.45).stroke({ width: 5, color: 0x8a8896, alpha: 0.55 });
  g.ellipse(x, y - r * 0.45, r * 0.92, r * 0.28).fill(0x45434a).stroke({ width: 3, color: LINE });
  g.ellipse(x, y - r * 0.45, r * 0.78, r * 0.2).fill(0x5fcf5a);
  g.ellipse(x - r * 0.25, y - r * 0.5, r * 0.3, r * 0.07).fill({ color: 0xd6ffc4, alpha: 0.55 });
}
