// The battle's short-lived effects (blasts, bursts, flashes, rings): drawings that fade out over
// their time, each on the ground under the enemies, over the enemies and shots, or over the heroes.

import type { Graphics, Texture } from 'pixi.js';
import { FxLevel } from './fxLevel';
import { FxParticles } from './fxParticles';

export interface Effect {
  ttl: number;
  max: number;
  /** Draws it into the level's Graphics, `life` going from 1 to 0. */
  draw?: (g: Graphics, life: number) => void;
  /** Or puts it on the level as it likes: sprites for its plain discs and squares (fxLevel.ts). */
  paint?: (level: FxLevel, life: number) => void;
  /** Drawn above the heroes instead of under them. */
  top?: boolean;
  /** Drawn on the ground, under the enemies. */
  ground?: boolean;
}

/** A round puff growing as it fades: the commonest effect, so its objects are kept for the next. */
class Burst implements Effect {
  ttl = 0;
  max = 0;
  x = 0;
  y = 0;
  r = 0;
  color = 0;

  paint(level: FxLevel, life: number): void {
    level.disc(this.x, this.y, this.r * (1.2 - life * 0.5), this.color, life * 0.45);
  }
}

/** Its three levels go into the view at their places in the drawing order. */
export class FxLayer {
  /** On the ground, under the enemies. */
  readonly ground: FxLevel;
  /** Over the enemies and the shots, under the heroes. */
  readonly mid: FxLevel;
  /** Over the heroes. */
  readonly top: FxLevel;
  /** The flying bits, drawn over the enemies with `mid` (one container, see fxParticles.ts). */
  readonly bits = new FxParticles();
  private list: Effect[] = [];
  private readonly spare: Burst[] = [];

  /** `disc` gives the baked disc the round puffs are sprites of (null: they are drawn). */
  constructor(disc?: () => Texture | null) {
    this.ground = new FxLevel(disc);
    this.mid = new FxLevel(disc);
    this.top = new FxLevel(disc);
  }

  clear(): void {
    this.list = [];
    this.bits.clear();
  }

  push(e: Effect): void {
    this.list.push(e);
  }

  effect(ttl: number, draw: (g: Graphics, life: number) => void, ground = false): void {
    this.list.push({ ttl, max: ttl, draw, ground });
  }

  /** An effect that puts itself on its level (`paint`), on the ground if `ground`. */
  paint(ttl: number, paint: (level: FxLevel, life: number) => void, ground = false): void {
    this.list.push({ ttl, max: ttl, paint, ground });
  }

  burst(x: number, y: number, r: number, color: number, ttl: number): void {
    const b = this.spare.pop() ?? new Burst();
    b.ttl = b.max = ttl;
    b.x = x;
    b.y = y;
    b.r = r;
    b.color = color;
    this.list.push(b);
  }

  /** Ages every effect by `dt` seconds, drops the ones that are over and draws the rest. */
  update(dt: number): void {
    const { ground, mid, top } = this;
    ground.begin();
    mid.begin();
    top.begin();
    // in place: a new array every frame was garbage
    const list = this.list;
    let n = 0;
    for (const e of list) {
      if ((e.ttl -= dt) > 0) list[n++] = e;
      else if (e instanceof Burst) this.spare.push(e);
    }
    list.length = n;
    for (const e of list) {
      const level = e.top ? top : e.ground ? ground : mid;
      const life = e.ttl / e.max;
      if (e.paint) e.paint(level, life);
      else e.draw?.(level.g, life);
    }
    ground.end();
    mid.end();
    top.end();
    this.bits.update(dt);
  }
}
