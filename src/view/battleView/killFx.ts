// The kills' share of the battle's bustle: each death's gold pops out as a coin that flies in an
// arc to the HUD's counter (wherever the HUD stands it, see `target`), and kills close together count up a streak (a gear and "×N", no words to
// translate) over the field, popping bigger at each milestone.

import { type BitmapText, Container, Graphics, type Text } from 'pixi.js';
import { INK } from '../potion';
import { COLORS } from '../ui';
import { numeralLabel, numeralLead } from './numerals';
import { DESIGN_W } from '../viewport';

/** Where the coins fly to until the app says (`target`): the HUD's coin on a portrait screen. */
export const COIN_TARGET = { x: 90, y: 60 };
/** How far a coin's flight bows out of the straight line, as a share of its length. */
export const ARC = 0.3;
/** Seconds a coin hops out of the wreck, then flies to the counter. */
const HOP = 0.28;
const FLY = 0.5;
/** Coins in the air at most; past it a kill's gold goes straight on the counter. */
const MAX_COINS = 48;
/** Seconds between kills that still keep a streak going, and the kills it takes to show. */
export const STREAK_GAP = 1;
export const STREAK_SHOWN = 5;
/** Streaks that pop bigger and shake the board a little. */
export const MILESTONES = [10, 25, 50, 100, 200];
/** Seconds the counter stays after the last kill of a streak. */
const STREAK_LINGER = 1.1;
/** Where the streak counter's gear stands: on the grass right of the road halfway down, clear of
 *  the hint banner (Hud.ts) and of where the road bends in at the top; "×200" still fits. */
const STREAK_POS = { x: DESIGN_W - 290, y: 700 };

interface Coin {
  x: number;
  y: number;
  /** Where its hop lands before it flies, and seconds since the kill. */
  hx: number;
  hy: number;
  t: number;
  /** Which way its flight bows: 1 or -1. */
  bow: number;
}

const easeOut = (p: number): number => 1 - (1 - p) * (1 - p);

/** A coin `r` across, its face tipped by `turn` (0..1 of a spin) so it seems to tumble. */
function coin(g: Graphics, x: number, y: number, r: number, turn: number, alpha: number): void {
  const w = r * Math.max(0.25, Math.abs(Math.cos(turn * Math.PI * 2)));
  g.ellipse(x, y, w, r).fill({ color: COLORS.gold, alpha }).stroke({ width: 4, color: INK, alpha });
  g.ellipse(x - w * 0.25, y - r * 0.3, w * 0.3, r * 0.22).fill({ color: 0xfff3b0, alpha });
}

/** A small gear, the streak counter's icon. */
function gearIcon(g: Graphics, x: number, y: number, r: number, angle: number): void {
  const pts: number[] = [];
  for (let i = 0; i < 32; i++) {
    const a = angle + (i * Math.PI * 2) / 32;
    const d = i % 4 < 2 ? r : r * 0.74;
    pts.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.poly(pts).fill(0x9aa6b8).stroke({ width: 5, color: INK, join: 'bevel' });
  g.circle(x, y, r * 0.3).fill(0x3a4250).stroke({ width: 3, color: INK });
}

export class KillFx extends Container {
  private readonly coins: Coin[] = [];
  private readonly g = new Graphics();
  private readonly icon = new Graphics();
  private readonly count: BitmapText | Text;
  private streak = 0;
  /** Seconds since the last kill, and since the counter last popped. */
  private sinceKill = 99;
  private sincePop = 99;
  private pop = 1;
  /** The size the gear was last drawn at. */
  private iconR = 0;
  private time = 0;
  /** A coin reached the counter (the HUD bumps its coin). */
  landed: () => void = () => {};
  /** The HUD's coin in this layer's space, read once a frame (the app's to set). */
  target: () => { x: number; y: number } = () => COIN_TARGET;

  constructor() {
    super();
    // drawn twice over: it pops up to 1.8 times its size on a milestone
    this.count = numeralLabel('kills', 72, { fill: COLORS.gold, stroke: { color: INK, width: 10 } }, 2);
    this.count.anchor.set(0, 0.5);
    this.addChild(this.g, this.icon, this.count);
    this.clear();
  }

  clear(): void {
    this.coins.length = 0;
    this.streak = 0;
    this.sinceKill = 99;
    this.g.clear();
    this.icon.visible = this.count.visible = false;
  }

  /** An enemy died at (x, y) worth `gold`; returns the streak's milestone it reached, else 0. */
  kill(x: number, y: number, gold: number): number {
    if (gold > 0 && this.coins.length < MAX_COINS) {
      // a hop up and to one side, the wreck's x decides which, so it needs no dice
      const side = (Math.floor(x * 7 + y * 3) % 2 ? 1 : -1) * (30 + ((x * 13) % 40));
      this.coins.push({ x, y, hx: x + side, hy: y - 70 - ((y * 11) % 40), t: 0, bow: side > 0 ? 1 : -1 });
    }
    this.streak = this.sinceKill <= STREAK_GAP ? this.streak + 1 : 1;
    this.sinceKill = 0;
    if (this.streak < STREAK_SHOWN) return 0;
    const milestone = MILESTONES.includes(this.streak) ? this.streak : 0;
    this.pop = milestone ? 1.8 : 1.25;
    this.sincePop = 0;
    this.count.text = `×${this.streak}`;
    return milestone;
  }

  update(dt: number): void {
    this.time += dt;
    this.sinceKill += dt;
    this.sincePop += dt;
    // left alone while no coin flies and none was drawn last frame: a cleared context is still
    // marked to be built again
    const g = this.coins.length || this.g.context.instructions.length ? this.g.clear() : this.g;
    const to = this.coins.length ? this.target() : COIN_TARGET;
    let n = 0;
    for (const c of this.coins) {
      c.t += dt;
      if (c.t >= HOP + FLY) {
        this.landed();
        continue;
      }
      this.coins[n++] = c;
      if (c.t < HOP) {
        const p = c.t / HOP;
        // up out of the wreck and over in an arc
        coin(g, c.x + (c.hx - c.x) * p, c.y + (c.hy - c.y) * easeOut(p) - 40 * Math.sin(p * Math.PI), 22, c.t * 3, 1);
      } else {
        const p = (c.t - HOP) / FLY;
        // along a curve bowed out to the side it hopped, quickening into the counter
        const k = p * p;
        const dx = to.x - c.hx;
        const dy = to.y - c.hy;
        const mx = (c.hx + to.x) / 2 - dy * ARC * c.bow;
        const my = (c.hy + to.y) / 2 + dx * ARC * c.bow;
        const a = (1 - k) * (1 - k);
        const b = 2 * (1 - k) * k;
        coin(g, a * c.hx + b * mx + k * k * to.x, a * c.hy + b * my + k * k * to.y, 22 - 8 * p, c.t * 3, 1);
      }
    }
    this.coins.length = n;
    const shown = this.streak >= STREAK_SHOWN && this.sinceKill < STREAK_GAP + STREAK_LINGER;
    this.icon.visible = this.count.visible = shown;
    if (!shown) return;
    // the pop settles back over a quarter second; it fades once the streak is broken
    const s = 1 + (this.pop - 1) * Math.max(0, 1 - this.sincePop / 0.25);
    const alpha = this.sinceKill <= STREAK_GAP ? 1 : 1 - (this.sinceKill - STREAK_GAP) / STREAK_LINGER;
    this.count.scale.set(s);
    this.count.alpha = this.icon.alpha = alpha;
    // drawn about its middle and turned as a whole; drawn again only while it pops, so its
    // outline keeps its width
    if (s !== this.iconR) {
      gearIcon(this.icon.clear(), 0, 0, 30 * s, 0);
      this.iconR = s;
    }
    this.icon.position.set(STREAK_POS.x, STREAK_POS.y);
    this.icon.rotation = this.time * 2;
    this.count.position.set(STREAK_POS.x + (36 + numeralLead(this.count)) * s, STREAK_POS.y);
  }
}
