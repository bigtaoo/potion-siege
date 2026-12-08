// The common ground of the reward shows (the chest, the crystals flying from a claim, a new
// potion's reveal): a clock that runs to a fixed length of at most 2.5 s, the sounds it calls on
// the way, a tap that skips to the end, and the calm way to play it when the player asked for
// less motion (the shake setting, or the system's reduced motion).

import { Container } from 'pixi.js';

/** The longest any one show runs, in seconds. */
export const SHOW_MAX = 2.5;

/**
 * The sounds a show asks for. A hook only: game/rewardSounds.ts says which sound each plays,
 * S06's new cues (open, unlock, star) where they are in, else the nearest old one or nothing.
 */
export type RewardCue = 'chestShake' | 'chestOpen' | 'gain' | 'unlock' | 'star' | 'count';

/** Where a show sends its crystals: the purse in the top bar, its count, and the amounts the
 *  count goes between. Read each frame, as the home screen may be built again under the show. */
export interface PurseTarget {
  purse: () => Container | null;
  count: () => { text: string; destroyed: boolean } | null;
  before: number;
  after: number;
}

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
/** 0..1 from `a` to `b` seconds. */
export const span = (t: number, a: number, b: number): number => (b <= a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a)));
export const easeOut = (p: number): number => 1 - (1 - p) ** 3;
/** Overshoots a little past 1 and settles back. */
export function backOut(p: number): number {
  const c = 1.70158;
  const q = p - 1;
  return 1 + (c + 1) * q * q * q + c * q * q;
}

/** Whether the show plays calm: the shake setting off, or (left as the system's) the system
 *  asking for reduced motion. Calm: nothing shakes, spins or flies; it fades and counts. */
export function calmShow(shake: boolean | null, reduced: boolean): boolean {
  return !(shake ?? !reduced);
}

/**
 * A show: `length` seconds drawn by `draw(t)`, its cues called as the clock passes them. A tap
 * (or the next show) calls `finish`, which draws the last frame and ends it at once.
 */
export abstract class Show extends Container {
  /** Whether it takes the taps under it (the chest and the reveal, over the whole page): a tap
   *  then skips it. A light show (crystals from a button) lets taps through. */
  abstract readonly blocking: boolean;
  /** Seconds it runs; at most SHOW_MAX. */
  abstract readonly length: number;
  /** The cues and when, in seconds. */
  protected cues: { at: number; cue: RewardCue }[] = [];
  /** Called with each cue as the clock passes it. */
  sound: (cue: RewardCue) => void = () => {};
  private age = 0;
  private ended = false;
  private next = 0;

  get done(): boolean {
    return this.ended;
  }

  get time(): number {
    return this.age;
  }

  /** Draws the frame `t` seconds in. */
  protected abstract draw(t: number): void;

  /** The page is `w` x `h` page units: the show lays itself out again. */
  layout(w: number, h: number): void {
    void w;
    void h;
  }

  update(dt: number): void {
    if (this.ended) return;
    this.age = Math.min(this.length, this.age + dt);
    while (this.next < this.cues.length && this.cues[this.next].at <= this.age) this.sound(this.cues[this.next++].cue);
    this.draw(this.age);
    if (this.age >= this.length) this.end();
  }

  /** Skips to the end: the last frame (the purse's count at its new amount), no more cues. */
  finish(): void {
    if (this.ended) return;
    this.age = this.length;
    this.next = this.cues.length;
    this.draw(this.length);
    this.end();
  }

  private end(): void {
    this.ended = true;
    this.visible = false;
  }
}
