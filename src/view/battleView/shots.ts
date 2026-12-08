// The heroes' shots as the battle draws them: thrown vials tumbling end over end, each trailing a
// short streak in its potion's colours edged in the palette's line, each leaving from the
// thrower's hand, or the placeholder shapes. A shot gone since the frame before has landed: where
// it was last drawn is handed out for its spark (`landed`), with what it dealt when it was a crit.

import type { Graphics } from 'pixi.js';
import type { Battle } from '../../sim/battle';
import type { Projectile } from '../../sim/types';
import { FP } from '../../sim/math/fixed';
import { SpriteLayer, potionLook } from '../art';
import { lerpX, lerpY } from '../fixedStep';
import { P } from '../kit/palette';
import { drawProjectile } from '../shapes';

/** Where a shot was drawn, and what it deals when it is a crit (0 otherwise). */
export interface ShotAt {
  x: number;
  y: number;
  crit: number;
}

/** What shot `p` of `b` deals when it is a crit, else 0: a crit is twice the hero's plain shot, a
 *  side bolt's is under it and does not count. */
export function critOf(b: Battle, p: Projectile): number {
  return p.damage > b.fixed.damage[p.kind][p.star - 1] * 1.2 ? Math.round(p.damage / FP) : 0;
}

/** Seconds a thrown vial takes to drift from the hand onto its true path. */
const LEAVE_HAND = 0.15;
/** A trail's length behind the vial and its half-width at the vial, in design units. */
export const TRAIL = { len: 64, half: 17 };
/** A streak from (x, y) back along (dx, dy) (a unit step away from the target), `len` long and
 *  `half` wide at its head, a point at its tail and a blunt nose ahead of the vial. */
function streak(x: number, y: number, dx: number, dy: number, len: number, half: number): number[] {
  // a fresh array each time: the drawing keeps the one it is given
  return [x - dx * half * 0.8, y - dy * half * 0.8, x - dy * half, y + dx * half, x + dx * len, y + dy * len, x + dy * half, y - dx * half];
}

export class ShotLayer {
  /** The vials' art; goes into the view at its place in the drawing order. */
  readonly art = new SpriteLayer();
  /** Thrown vials still leaving the hand: how far the hand was from where the sim spawned them. */
  private readonly launches = new Map<number, { dx: number; dy: number; at: number }>();
  /** Where each shot was drawn last frame and this one, swapped each frame (points reused). */
  private was = new Map<number, ShotAt>();
  private now = new Map<number, ShotAt>();
  /** The shots gone since the frame before: where each was last drawn. */
  readonly landed: ShotAt[] = [];

  clear(): void {
    this.launches.clear();
    this.was.clear();
    this.now.clear();
    this.landed.length = 0;
  }

  /** Notes shot `id` drawn at (x, y) this frame, dealing `crit` if a crit. */
  private seen(id: number, x: number, y: number, crit: number): void {
    const at = this.was.get(id) ?? { x, y, crit };
    at.x = x;
    at.y = y;
    at.crit = crit;
    this.was.delete(id);
    this.now.set(id, at);
  }

  /** Shot `projectile` left a hand (dx, dy) from where the sim spawned it, at `now` seconds. */
  launch(projectile: number, dx: number, dy: number, now: number): void {
    for (const [id, l] of this.launches) if (now - l.at > LEAVE_HAND) this.launches.delete(id);
    this.launches.set(projectile, { dx, dy, at: now });
  }

  /** Starts the art and draws the shots of `b` `alpha` of the way through its last tick, at `t`
   *  seconds, the trails and shapes on `w`; the caller ends the art (the commander's flasks go in
   *  it too). */
  draw(b: Battle, alpha: number, t: number, w: Graphics): void {
    this.art.begin();
    this.now.clear();
    for (const p of b.projectiles) {
      const look = potionLook(p.kind);
      if (!look) {
        this.seen(p.id, lerpX(p, alpha), lerpY(p, alpha), critOf(b, p));
        drawProjectile(w, p.kind, lerpX(p, alpha), lerpY(p, alpha));
        continue;
      }
      // a thrown vial tumbling end over end, trailing fire; it leaves from the thrower's hand
      let px = lerpX(p, alpha);
      let py = lerpY(p, alpha);
      const tx = p.tx / FP;
      const ty = p.ty / FP;
      const launch = this.launches.get(p.id);
      if (launch) {
        const k = 1 - (t - launch.at) / LEAVE_HAND;
        if (k <= 0) this.launches.delete(p.id);
        else {
          px += launch.dx * k * k;
          py += launch.dy * k * k;
        }
      }
      this.seen(p.id, px, py, critOf(b, p));
      const len = Math.hypot(tx - px, ty - py) || 1;
      const dx = (px - tx) / len;
      const dy = (py - ty) / len;
      // the trail: a flat streak in the potion's colour, edged, with a lighter core
      const { len: L, half: H } = TRAIL;
      w.poly(streak(px, py, dx, dy, L, H)).fill(look.glow[1]).stroke({ width: 4, color: P.line, join: 'round' });
      w.poly(streak(px, py, dx, dy, L * 0.6, H * 0.5)).fill(look.glow[2]);
      const s = this.art.put(look.body, px, py, 44 + p.star * 4);
      s.anchor.set(0.5);
      s.rotation = t * 14 + p.id;
    }
    // the ones not drawn again have landed
    this.landed.length = 0;
    for (const at of this.was.values()) this.landed.push(at);
    [this.was, this.now] = [this.now, this.was];
  }
}
