// A number that rolls up to its amount: the result board's "+N" from 0 as the board opens, and
// from N to 2N when the rewarded ×2 pays. It swells a little as it lands. On the show's own
// clock (update), so a tap that skips the show lands the number too (finish).

import type { Text } from 'pixi.js';
import { t } from '../../i18n';
import { rolled } from './gemFlight';
import { span, type RewardCue } from './show';

/** Seconds a roll takes, and the swell after it lands. */
export const ROLL = 0.6;
const SWELL = 0.2;

export class CountRoll {
  /** Called with 'count' as the roll starts. */
  sound: (cue: RewardCue) => void = () => {};
  private age = 0;
  private started = false;
  private readonly base: number;

  /** Rolls `text` from `from` to `to` after `delay` seconds; `format` writes the number. */
  constructor(
    private readonly text: Text,
    private readonly from: number,
    private readonly to: number,
    private readonly delay = 0,
    private readonly format: (n: number) => string = (n) => t('reward', { n }),
  ) {
    this.base = text.scale.x;
    this.draw();
  }

  get done(): boolean {
    return this.age >= this.delay + ROLL + SWELL;
  }

  update(dt: number): void {
    if (this.done) return;
    this.age += dt;
    if (!this.started && this.age >= this.delay) {
      this.started = true;
      this.sound('count');
    }
    this.draw();
  }

  /** Lands it: the amount, at rest, no sound. */
  finish(): void {
    this.started = true;
    this.age = this.delay + ROLL + SWELL;
    this.draw();
  }

  private draw(): void {
    if (this.text.destroyed) return;
    this.text.text = this.format(rolled(this.from, this.to, span(this.age, this.delay, this.delay + ROLL)));
    const after = this.age - this.delay - ROLL;
    this.text.scale.set(this.base * (after > 0 && after < SWELL ? 1 + 0.15 * Math.sin((after / SWELL) * Math.PI) : 1));
  }
}
