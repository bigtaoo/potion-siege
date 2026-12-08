// The layer the reward shows play on, over the home screen and the result board, under the
// screen wipe and the pause. One show at a time and never a queue: a new one lands the one
// playing (its last frame drawn, the purse at its new count) and starts at once, so claims
// tapped in a row each show without waiting on the one before. A blocking show (the chest, a
// new potion) takes every tap on the page, and a tap skips it.

import { Container, Rectangle } from 'pixi.js';
import { type RewardCue, type Show } from './show';

export class RewardLayer extends Container {
  /** Called with each cue of the show playing (game/rewardFlow.ts plays them). */
  sound: (cue: RewardCue) => void = () => {};
  private current: Show | null = null;
  private w = 1080;
  private h = 1920;

  constructor() {
    super();
    this.label = 'reward';
    this.eventMode = 'passive';
    this.on('pointerdown', () => this.skip());
  }

  /** The show playing, if any. */
  get playing(): Show | null {
    return this.current;
  }

  /** Whether a show is up that takes the page's taps. */
  get blocking(): boolean {
    return !!this.current && this.current.blocking;
  }

  /** Lands the show playing, if any, and starts `show`. */
  play(show: Show): Show {
    this.skip();
    show.sound = (cue) => this.sound(cue);
    show.layout(this.w, this.h);
    // its first frame over the one landed: the purse shows where this show starts from
    show.update(0);
    this.current = show;
    this.addChild(show);
    this.hold();
    return show;
  }

  /** Lands the show playing: its last frame, no more of its sounds. */
  skip(): void {
    const s = this.current;
    if (!s) return;
    this.current = null;
    s.finish();
    this.drop(s);
    this.hold();
  }

  /** Lands a show that lets taps through (a button's crystals): another tap is on its way. */
  land(): void {
    if (this.current && !this.current.blocking) this.skip();
  }

  /** The page is `w` x `h` units (the menu's): the shows lay out again. */
  layout(w: number, h: number): void {
    if (Math.abs(w - this.w) < 0.5 && Math.abs(h - this.h) < 0.5) return;
    this.w = w;
    this.h = h;
    this.current?.layout(w, h);
    this.hold();
  }

  update(dt: number): void {
    const s = this.current;
    if (!s) return;
    s.update(dt);
    if (s.done) {
      this.current = null;
      this.drop(s);
      this.hold();
    }
  }

  /** Takes the page's taps while a blocking show is up, none otherwise. */
  private hold(): void {
    const on = this.blocking;
    this.eventMode = on ? 'static' : 'passive';
    this.hitArea = on ? new Rectangle(0, 0, this.w, this.h) : null;
    this.cursor = on ? 'pointer' : 'auto';
  }

  private drop(s: Show): void {
    s.sound = () => {};
    this.removeChild(s);
    s.destroy({ children: true });
  }
}
