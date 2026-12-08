// The light show for crystals from a button (the day's reward, a task, an achievement, the
// first week's gift): "+N" pops up where it was claimed and the crystals fly from there into the
// purse, its count rolling up. It takes no taps: the page stays live under it, and the next tap
// or claim only lands it at once. Calm: the crystals fade where they burst; the count rolls.

import type { Text } from 'pixi.js';
import { t } from '../../i18n';
import { label } from '../ui';
import { P } from '../kit/palette';
import { GemFlight } from './gemFlight';
import { backOut, easeOut, Show, span, type PurseTarget } from './show';

/** Seconds the "+N" stays after the last crystal lands. */
const TAIL = 0.12;

export class GainShow extends Show {
  readonly blocking = false;
  readonly length: number;
  private readonly gems: GemFlight;
  private readonly pop: Text;

  constructor(
    gain: number,
    private readonly from: { x: number; y: number },
    target: PurseTarget | null,
    private readonly calm: boolean,
  ) {
    super();
    this.label = 'gainShow';
    this.eventMode = 'none';
    this.gems = new GemFlight(gain, target, !calm);
    this.pop = label(t('reward', { n: gain }), 64, { fill: P.cream });
    this.addChild(this.gems, this.pop);
    this.length = this.gems.length + TAIL;
    this.cues = [{ at: 0, cue: 'gain' }];
    this.draw(0);
  }

  protected draw(time: number): void {
    this.gems.draw(time, this.from);
    const p = span(time, 0, 0.3);
    const out = 1 - span(time, this.length - 0.35, this.length);
    this.pop.position.set(this.from.x, this.from.y - 60 - (this.calm ? 0 : 50 * easeOut(p)));
    this.pop.scale.set(this.calm ? 1 : 0.5 + 0.5 * backOut(p));
    this.pop.alpha = Math.min(1, p * 3) * out;
    if (time >= this.length) this.gems.settle();
  }
}
