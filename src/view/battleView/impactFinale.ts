// The battle's last beat on the field, before the result board comes up (overlay/endShow.ts):
// lost, cracks run down through the wall where it shows past the potions (its merlons along the
// front, its inner face and the health tube at the back) and stone chips fly off the merlons;
// won, the potions on the wall hop for joy together. View only; flat strokes in the palette line.

import { Graphics } from 'pixi.js';
import type { Battle } from '../../sim/battle';
import { FP, toFp } from '../../sim/math/fixed';
import { BALANCE } from '../../sim/types';
import { LIGHT, P } from '../kit/palette';
import { DESIGN_W } from '../viewport';
import { BAR_H, BAR_Y, WALL_BOTTOM, WALL_TOP } from './wall';

/** Seconds the cracks take to run through the wall. */
export const CRACK_TIME = 0.5;
/** The potions' cheer: hops, each `hop` design units high and `time` long, for `count` hops. */
export const CHEER = { hop: 30, time: 0.36, count: 4 };
/** Seconds the stone chips knocked off the merlons fly. */
export const CHIP_TIME = 0.7;
/** Where the cracks run along the wall, as shares of its width. */
const STARTS = [0.16, 0.4, 0.63, 0.86];
const SEGMENTS = 4;
/** The merlons stand from 54 to 32 units in front of a column's front edge (stone.ts wallTop). */
const MERLON = 54;
const CHIPS = 3;
const FALL = 1400;

interface Chip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
}

/** A number 0..1 from two, the same each time (no dice from the battle). */
function hash(a: number, b: number): number {
  const s = Math.sin(a * 91.17 + b * 47.53) * 43758.5453;
  return s - Math.floor(s);
}

export class Finale extends Graphics {
  private age = 0;
  private result: 'won' | 'lost' | null = null;
  /** Each crack's corners, worked out once at the loss, and the chips knocked off. */
  private cracks: number[][] = [];
  private chips: Chip[] = [];

  override clear(): this {
    super.clear();
    this.age = 0;
    this.result = null;
    this.cracks = [];
    this.chips = [];
    return this;
  }

  /** The battle is over: the wall breaks or the potions cheer. `b`: where its front edge stands. */
  end(won: boolean, b?: Battle | null): void {
    this.age = 0;
    this.result = won ? 'won' : 'lost';
    this.cracks = [];
    this.chips = [];
    if (won) return;
    const zig = (x: number, y0: number, y1: number, i: number, k0: number): number[] => {
      const pts = [x, y0];
      for (let k = 1; k <= SEGMENTS; k++) {
        x += (hash(i, k + k0) - 0.5) * 34;
        pts.push(x, y0 + ((y1 - y0) * k) / SEGMENTS + (hash(k + k0, i) - 0.5) * 6);
      }
      return pts;
    };
    STARTS.forEach((s, i) => {
      const x = DESIGN_W * s;
      const front = b ? b.wallFront(toFp(x)) / FP + BALANCE.field.parapet : WALL_TOP;
      // down through a merlon and the parapet under it, and down the inner face through the tube
      this.cracks.push(zig(x, front - MERLON + 2, front + 2, i, 0), zig(x + 30, WALL_BOTTOM - 6, BAR_Y + BAR_H + 12, i, 9));
      for (let c = 0; c < CHIPS; c++) {
        const side = c % 2 ? 1 : -1;
        this.chips.push({ x: x + side * 10, y: front - MERLON + 6, vx: side * (60 + 140 * hash(i, c + 20)), vy: -(380 + 260 * hash(c + 20, i)), size: 7 + 6 * hash(i + c, 3) });
      }
    });
  }

  /** Whether the battle's end is shown (until cleared, as a revive puts the battle back on). */
  get over(): boolean {
    return this.result !== null;
  }

  /** How high the potions stand off the wall now (0 but in a win's cheer). */
  get hop(): number {
    if (this.result !== 'won') return 0;
    const n = this.age / CHEER.time;
    if (n >= CHEER.count) return 0;
    const p = n - Math.floor(n);
    return CHEER.hop * 4 * p * (1 - p);
  }

  /** Moves on `dt` seconds and draws the cracks so far. */
  update(dt: number): void {
    if (!this.result) return;
    this.age += dt;
    if (this.result !== 'lost') return;
    const t = this.age;
    const p = Math.min(1, t / CRACK_TIME);
    if (t - dt >= CHIP_TIME && t - dt >= CRACK_TIME) return; // drawn whole already
    super.clear();
    for (const pts of this.cracks) {
      const n = Math.max(2, Math.ceil((pts.length / 2) * p));
      const part = pts.slice(0, n * 2);
      this.poly(part, false).stroke({ width: 8, color: P.line, join: 'round', cap: 'round' });
      this.poly(part.slice(), false).stroke({ width: 3, color: LIGHT.wallSeam, join: 'round', cap: 'round' });
    }
    // the chips knocked off the merlons, flying out toward the road and falling back
    if (t >= CHIP_TIME) return;
    const a = Math.min(1, (CHIP_TIME - t) / 0.2);
    for (const c of this.chips) {
      const x = c.x + c.vx * t;
      const y = c.y + c.vy * t + 0.5 * FALL * t * t;
      const r = c.size;
      const k = Math.cos(t * 9 + c.x);
      this.poly([x - r, y - r * 0.5 * k, x + r * 0.7, y - r, x + r, y + r * 0.6 * k, x - r * 0.4, y + r]).fill({ color: LIGHT.wall, alpha: a }).stroke({ width: 3, color: P.line, alpha: a });
    }
  }
}
