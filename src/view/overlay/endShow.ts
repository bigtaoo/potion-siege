// How the result board comes up: the field's last beat plays first (the boss's blast, the wall
// cracking, the potions' cheer: battleView/impactFinale.ts) while the screen darkens, then the
// board opens in 180 ms easing out past its size and back, its lit stars drop in one by one and,
// on a win, confetti falls. Only motion: the board's look is endRows.ts's. Flat fills, no blend
// modes; the confetti thins out on a lower quality level.

import { Container, Graphics } from 'pixi.js';
import { backOut } from '../battleView/bannerStage';
import { particles } from '../battleView/impactTier';
import { P } from '../kit/palette';
import type { RewardCue } from '../reward/show';

/** Seconds the field's last beat plays before the board opens, won and lost. */
export const HOLD = { won: 0.75, lost: 0.55 };
/** Seconds the board takes to open. */
export const OPEN = 0.18;
/** When the first star drops after the board opens, the gap between stars, and each one's fall. */
export const STAR = { after: 0.2, gap: 0.3, fall: 0.28, from: 220 };
/** Confetti: pieces at full quality, and how long they fall. */
export const CONFETTI = { count: 70, time: 3.2 };
const COLORS = [P.brass, P.red, P.green, P.cream, 0x5aa9e6, 0xb58cff];

interface Piece {
  x: number;
  y: number;
  vy: number;
  sway: number;
  spin: number;
  size: number;
  color: number;
}

interface Drop {
  star: Container;
  y: number;
  scale: number;
  ring: Graphics;
}

export class EndShow extends Graphics {
  /** Called with 'star' as each lit star lands. */
  sound: (cue: RewardCue) => void = () => {};
  private age = 0;
  private landed = 0;
  private readonly hold: number;
  private readonly baseScale: number;
  private readonly drops: Drop[] = [];
  private readonly pieces: Piece[] = [];
  private finished = false;
  /** Set by finish: the stars land at once, without a sound each. */
  private skipping = false;

  /** Stages `box` (the board) over `shade` on a `w` x `h` page; `cheer`: a win's confetti. */
  constructor(
    private readonly shade: Container,
    private readonly box: Container,
    won: boolean,
    cheer: boolean,
    w: number,
    h: number,
  ) {
    super();
    this.hold = won ? HOLD.won : HOLD.lost;
    this.baseScale = box.scale.x;
    // the lit stars, left to right: the order they are won
    const lit: Container[] = [];
    const find = (c: Container) => {
      for (const ch of c.children) {
        if (ch.label === 'star') lit.push(ch);
        else if (ch.children.length) find(ch);
      }
    };
    find(box);
    lit.sort((a, b) => a.x - b.x);
    for (const star of lit) {
      const ring = new Graphics();
      ring.position.copyFrom(star.position);
      star.parent?.addChild(ring);
      this.drops.push({ star, y: star.y, scale: star.scale.x, ring });
    }
    if (cheer) {
      const n = particles(CONFETTI.count);
      for (let i = 0; i < n; i++) {
        this.pieces.push({
          x: Math.random() * w,
          y: -20 - Math.random() * h * 0.35,
          vy: 320 + Math.random() * 260,
          sway: Math.random() * Math.PI * 2,
          spin: 4 + Math.random() * 6,
          size: 12 + Math.random() * 10,
          color: COLORS[i % COLORS.length],
        });
      }
    }
    this.eventMode = 'none';
    this.update(0);
  }

  /** Whether everything stands at rest. */
  get done(): boolean {
    return this.finished;
  }

  /** Puts everything at rest at once. */
  finish(): void {
    this.skipping = true;
    this.update(this.hold + OPEN + STAR.after + STAR.gap * this.drops.length + CONFETTI.time + 1);
  }

  update(dt: number): void {
    if (this.finished) return;
    this.age += dt;
    const t = this.age;
    // the screen darkens while the field's last beat plays
    this.shade.alpha = Math.min(1, t / (this.hold + 0.2));
    // the board opens
    const open = Math.max(0, Math.min(1, (t - this.hold) / OPEN));
    // see-through and deaf to taps until it opens, so no tap lands on a button not yet seen
    this.box.interactiveChildren = open > 0;
    this.box.alpha = Math.min(1, open * 1.5);
    this.box.scale.set(this.baseScale * (0.6 + 0.4 * backOut(open)));
    // the stars drop in
    let stars = true;
    this.drops.forEach((d, i) => {
      const p = Math.max(0, Math.min(1, (t - this.hold - OPEN - STAR.after - i * STAR.gap) / STAR.fall));
      d.star.alpha = p > 0 ? 1 : 0;
      d.star.y = d.y - STAR.from * (1 - p) * (1 - p);
      d.star.scale.set(d.scale * (1 + 0.8 * (1 - backOut(p))));
      // a brass ring thrown out where it lands
      const q = p < 1 ? 0 : Math.min(1, (t - this.hold - OPEN - STAR.after - i * STAR.gap - STAR.fall) / 0.3);
      d.ring.clear();
      if (q > 0 && q < 1) d.ring.circle(0, 0, 50 + 70 * q).stroke({ width: 8 * (1 - q) + 2, color: P.brassLight, alpha: 1 - q });
      if (p >= 1 && i >= this.landed) {
        this.landed = i + 1;
        if (!this.skipping) this.sound('star');
      }
      if (q < 1) stars = false;
    });
    // the confetti
    this.clear();
    const ct = t - this.hold;
    let falling = false;
    if (ct > 0 && ct < CONFETTI.time) {
      falling = this.pieces.length > 0;
      const a = Math.min(1, (CONFETTI.time - ct) / 0.5);
      for (const c of this.pieces) {
        const y = c.y + c.vy * ct;
        const x = c.x + Math.sin(c.sway + ct * 3) * 30;
        const ang = c.sway + ct * c.spin;
        // flutters: its width turns with it
        const hw = (c.size / 2) * Math.abs(Math.cos(ang * 1.3));
        const hh = c.size * 0.32;
        const cs = Math.cos(ang);
        const sn = Math.sin(ang);
        this.poly([x - hw * cs + hh * sn, y - hw * sn - hh * cs, x + hw * cs + hh * sn, y + hw * sn - hh * cs, x + hw * cs - hh * sn, y + hw * sn + hh * cs, x - hw * cs - hh * sn, y - hw * sn + hh * cs]).fill({ color: c.color, alpha: a });
      }
    } else if (ct <= 0) falling = this.pieces.length > 0;
    this.finished = open >= 1 && stars && !falling;
    if (this.finished) {
      this.shade.alpha = 1;
      for (const d of this.drops) d.ring.destroy();
    }
  }
}
