// What hangs over the battle in the screen's own frame, not the field's: the boss's long bar at
// the top of the screen, and the plates behind the wave banner (the Hud's words): a dark one with
// a brass rim for a wave, a red one with warning stripes for the boss's, the screen's edges
// flashing red as it comes. Flat fills edged in the palette line, one Graphics drawn only while
// something shows.

import { Container, Graphics } from 'pixi.js';
import type { BattleEvent, Enemy } from '../../sim/types';
import { P } from '../kit/palette';
import { DESIGN_H, DESIGN_W } from '../viewport';

/** The boss bar: centred under the top bar, `w` x `h`, with a badge at its left end. */
export const BOSS_BAR = { y: 150, w: 720, h: 30, badge: 34 };
/** Where the Hud's wave banner stands (Hud.ts BANNER_Y, BOSS_BANNER_Y) and how long it stays. */
export const WAVE_PLATE = { y: 270, bossY: 620, w: 820, h: 124, time: 2 };
/** Seconds the plate takes to swing open, and the boss bar to come in and to go. */
const OPEN = 0.18;
const BAR_IN = 0.25;
const BAR_OUT = 0.4;
/** The red edges' flashes as the boss wave comes: how many, over how long, how thick. */
export const ALARM = { flashes: 3, time: 1.8, edge: 22 };

const BASE = 0x1d1410;
const PLATE = 0x2a1d14;
const RED_PLATE = 0x8e1f16;
const TRAIL = 0xf6e7c8;
const SHIELD = 0x8fd3ff;

/** Eases past 1 and back, as panels open. */
export function backOut(p: number): number {
  const c = 1.70158;
  const q = p - 1;
  return 1 + (c + 1) * q * q * q + c * q * q;
}

/** What the boss bar shows: the boss and the hit points its bar still shows behind the red. */
export interface BossShown {
  boss: Enemy | null;
  trail: number;
}

export class BannerStage extends Container {
  private readonly g = new Graphics();
  /** Seconds the wave plate has left, and whether it is the boss's. */
  private plate = 0;
  private bossPlate = false;
  private alarm = 0;
  /** The boss bar's fade (0..1), and the last values it showed, kept while it fades out. */
  private bar = 0;
  private readonly shown = { hp: 0, max: 1, trail: 0, shield: 0, shieldMax: 0 };
  private drawn = false;
  /** The bar's fade and values last drawn with nothing else (fade -1: something else was drawn). */
  private readonly barDrawn = { bar: -1, shown: { hp: 0, max: 1, trail: 0, shield: 0, shieldMax: 0 } };

  constructor() {
    super();
    this.addChild(this.g);
  }

  clear(): void {
    this.plate = this.alarm = this.bar = 0;
    this.g.clear();
    this.drawn = false;
    this.barDrawn.bar = -1;
  }

  /** Whether anything shows (for the tests). */
  get showing(): boolean {
    return this.drawn;
  }

  /** A wave coming in puts its plate up, the boss's with the alarm. */
  react(events: readonly BattleEvent[]): void {
    for (const ev of events) {
      if (ev.type !== 'wave') continue;
      this.plate = WAVE_PLATE.time;
      this.bossPlate = ev.boss;
      if (ev.boss) this.alarm = ALARM.time;
    }
  }

  /** Moves on `dt` seconds and draws. `paused`: the Hud takes its banner down then, so the plate goes too. */
  update(dt: number, boss: BossShown, paused = false): void {
    if (paused) this.plate = this.alarm = 0;
    this.plate = Math.max(0, this.plate - dt);
    this.alarm = Math.max(0, this.alarm - dt);
    const e = boss.boss;
    if (e) {
      this.bar = Math.min(1, this.bar + dt / BAR_IN);
      const s = this.shown;
      s.hp = Math.max(0, e.hp);
      s.max = e.maxHp || 1;
      s.trail = Math.max(e.hp, boss.trail);
      s.shield = e.shield ?? 0;
      s.shieldMax = e.shieldMax ?? 0;
    } else this.bar = Math.max(0, this.bar - dt / BAR_OUT);
    const g = this.g;
    if (!this.drawn && this.plate <= 0 && this.alarm <= 0 && this.bar <= 0) return;
    // the boss bar alone, as last drawn: left as it is rather than tessellated anew every frame
    if (this.plate <= 0 && this.alarm <= 0 && this.sameBar()) return;
    g.clear();
    this.drawn = this.plate > 0 || this.alarm > 0 || this.bar > 0;
    if (this.alarm > 0) this.edges(g);
    if (this.plate > 0) this.wavePlate(g);
    if (this.bar > 0) this.bossBar(g);
    const d = this.barDrawn;
    d.bar = this.plate > 0 || this.alarm > 0 ? -1 : this.bar;
    Object.assign(d.shown, this.shown);
  }

  /** Whether the bar last drawn, alone, is the one to draw now. */
  private sameBar(): boolean {
    const { bar, shown: a } = this.barDrawn;
    const b = this.shown;
    return bar === this.bar && a.hp === b.hp && a.max === b.max && a.trail === b.trail && a.shield === b.shield && a.shieldMax === b.shieldMax;
  }

  /** The screen's edges flashing red, ALARM.flashes times. */
  private edges(g: Graphics): void {
    const p = 1 - this.alarm / ALARM.time;
    const a = 0.6 * Math.abs(Math.sin(p * Math.PI * ALARM.flashes));
    const t = ALARM.edge;
    g.rect(0, 0, DESIGN_W, t).rect(0, DESIGN_H - t, DESIGN_W, t).rect(0, t, t, DESIGN_H - 2 * t).rect(DESIGN_W - t, t, t, DESIGN_H - 2 * t).fill({ color: P.red, alpha: a });
  }

  /** The plate behind the banner's words, swinging open sideways and fading with them. */
  private wavePlate(g: Graphics): void {
    const { w: W, h: H, time } = WAVE_PLATE;
    const open = backOut(Math.min(1, (time - this.plate) / OPEN));
    const a = Math.min(1, this.plate);
    const w = W * open;
    const y = this.bossPlate ? WAVE_PLATE.bossY : WAVE_PLATE.y;
    const x = DESIGN_W / 2 - w / 2;
    const top = y - H / 2;
    g.roundRect(x, top, w, H, 18).fill({ color: this.bossPlate ? RED_PLATE : PLATE, alpha: 0.9 * a }).stroke({ width: 10, color: P.line, alpha: a });
    g.roundRect(x + 5, top + 5, w - 10, H - 10, 14).stroke({ width: 4, color: P.brass, alpha: a });
    if (!this.bossPlate || w < 260) return;
    // the boss's: black warning stripes at both ends
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? x + 16 : x + w - 16 - 84;
      for (let i = 0; i < 3; i++) {
        const sx = x0 + i * 30;
        g.poly([sx, top + H - 14, sx + 16, top + H - 14, sx + 40, top + 14, sx + 24, top + 14]).fill({ color: P.line, alpha: 0.85 * a });
      }
    }
  }

  /** The boss's bar at the top of the screen: dark base, the drained part in cream, the rest red. */
  private bossBar(g: Graphics): void {
    const { y, w, h, badge } = BOSS_BAR;
    const a = this.bar;
    const s = this.shown;
    const x = DESIGN_W / 2 - w / 2 + badge / 2;
    const top = y - h / 2;
    const fill = (v: number) => Math.max(0, Math.min(1, v / s.max)) * (w - 8);
    g.roundRect(x - 6, top - 6, w + 12, h + 12, (h + 12) / 2).fill({ color: P.line, alpha: a });
    g.roundRect(x - 2, top - 2, w + 4, h + 4, (h + 4) / 2).fill({ color: P.brass, alpha: a });
    g.roundRect(x + 2, top + 2, w - 4, h - 4, (h - 4) / 2).fill({ color: BASE, alpha: a });
    const tw = fill(s.trail);
    if (tw > 1) g.roundRect(x + 4, top + 4, tw, h - 8, (h - 8) / 2).fill({ color: TRAIL, alpha: a });
    const rw = fill(s.hp);
    if (rw > 1) {
      g.roundRect(x + 4, top + 4, rw, h - 8, (h - 8) / 2).fill({ color: P.red, alpha: a });
      g.rect(x + 4 + (h - 8) / 2, top + 6, Math.max(0, rw - (h - 8)), 4).fill({ color: 0xffffff, alpha: 0.3 * a });
    }
    if (s.shieldMax > 0 && s.shield > 0) g.rect(x + 4, top + 4, (s.shield / s.shieldMax) * (w - 8), 6).fill({ color: SHIELD, alpha: a });
    // the badge: a brass gear with a red eye, the clockwork army's boss
    const bx = x - 10;
    g.circle(bx, y, badge + 5).fill({ color: P.line, alpha: a });
    const teeth: number[] = [];
    for (let i = 0; i < 16; i++) {
      const ang = (i * Math.PI) / 8;
      const r = i % 2 ? badge * 0.86 : badge;
      teeth.push(bx + Math.cos(ang) * r, y + Math.sin(ang) * r);
    }
    g.poly(teeth).fill({ color: P.brass, alpha: a });
    g.circle(bx, y, badge * 0.5).fill({ color: P.red, alpha: a }).stroke({ width: 4, color: P.line, alpha: a });
  }
}
