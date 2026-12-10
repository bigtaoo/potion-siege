// The runes a battle earned, rolled on the home screen (game/runeFlow.ts): the page goes dark,
// the stones pop up one after another in a row (two rows past six) with each one's kind and tier
// under it, "New rune" over them, and a line under them when a full bag turned runes into shards.
// Calm: no pop or spin; it fades in and out. Out of the main chunk with the runes' flow.

import '../../i18n/cardsText';
import { Container, Graphics, type Text } from 'pixi.js';
import { t } from '../../i18n';
import type { RuneDrop } from '../../sim/runeRoll';
import { runeKind, runeTier } from '../../sim/runeCodes';
import { label } from '../ui';
import { P } from '../kit/palette';
import { rt } from '../runes/text';
import { runeStone, TIER_COLOR } from '../runes/stone';
import { backOut, easeOut, Show, span } from './show';

const TIERS = ['common', 'rare', 'epic', 'legendary'] as const;
/** Stones a row, and the gap between their centres. */
const ROW = 6;
const STEP = 170;
/** The beats, in seconds: dark, the first stone, each next one after, words, fade. */
export const RUNE_BEATS = { dark: 0.2, first: 0.2, each: 0.12, fade: [2.1, 2.45] } as const;
export const RUNE_CALM = { in: 0.3, fade: [1.5, 1.8] } as const;

export class RuneShow extends Show {
  readonly blocking = true;
  readonly length: number;
  private readonly shade = new Graphics();
  private readonly spot = new Container();
  private readonly stones: Container[] = [];
  private readonly head: Text;
  private readonly gone: Text | null;
  private readonly hint: Text;

  constructor(
    drops: readonly RuneDrop[],
    private readonly calm: boolean,
  ) {
    super();
    this.label = 'runeShow';
    this.head = label(drops.length > 1 ? rt('gotMany', { n: drops.length }) : rt('got'), 80, { fill: P.brassLight, wordWrap: true, wordWrapWidth: 940 });
    this.head.y = -260;
    this.spot.addChild(this.head);
    const rows = Math.ceil(drops.length / ROW);
    drops.forEach((d, i) => {
      const row = Math.floor(i / ROW);
      const inRow = Math.min(ROW, drops.length - row * ROW);
      const c = new Container();
      c.position.set((i % ROW - (inRow - 1) / 2) * STEP, (row - (rows - 1) / 2) * 250);
      const tier = runeTier(d.rune);
      c.addChild(new Graphics().circle(0, 0, 78).fill({ color: TIER_COLOR[tier], alpha: 0.3 }), runeStone(d.rune, 58));
      const name = label(rt(runeKind(d.rune)), 30, { fill: P.cream });
      name.y = 90;
      const kind = label(t(`cards.rarity.${TIERS[tier]}`), 26, { fill: TIER_COLOR[tier] });
      kind.y = 124;
      for (const x of [name, kind]) if (x.width > STEP - 8) x.scale.set((STEP - 8) / x.width);
      c.addChild(name, kind);
      if (d.gone !== undefined && d.gone === d.rune) c.alpha = 0.5;
      this.stones.push(c);
      this.spot.addChild(c);
    });
    const shards = drops.reduce((n, d) => n + (d.shards ?? 0), 0);
    this.gone = shards > 0 ? label(rt('gone', { n: shards }), 44, { fill: P.cream, wordWrap: true, wordWrapWidth: 900 }) : null;
    if (this.gone) {
      this.gone.y = rows * 125 + 110;
      this.spot.addChild(this.gone);
    }
    this.hint = label(t('reveal.skip'), 34, { fill: P.soft });
    this.addChild(this.shade, this.spot, this.hint);
    this.length = calm ? RUNE_CALM.fade[1] : RUNE_BEATS.fade[1];
    this.cues = [{ at: calm ? 0 : RUNE_BEATS.first, cue: 'unlock' }];
    this.layout(1080, 1920);
    this.draw(0);
  }

  override layout(w: number, h: number): void {
    this.shade.clear().rect(0, 0, w, h).fill(0x0b0806);
    this.spot.position.set(w / 2, h * 0.44);
    this.spot.scale.set(Math.min(1.2, w / 1080, h / 1400));
    this.head.y = -Math.ceil(this.stones.length / ROW) * 125 - 120;
    this.hint.position.set(w / 2, h * 0.44 + this.spot.scale.y * (Math.ceil(this.stones.length / ROW) * 125 + (this.gone ? 220 : 150)));
  }

  protected draw(time: number): void {
    if (this.calm) {
      const a = easeOut(span(time, 0, RUNE_CALM.in)) * (1 - span(time, RUNE_CALM.fade[0], RUNE_CALM.fade[1]));
      this.shade.alpha = 0.85 * a;
      this.spot.alpha = a;
      this.hint.alpha = 0.8 * a;
      return;
    }
    const b = RUNE_BEATS;
    const out = 1 - span(time, b.fade[0], b.fade[1]);
    this.shade.alpha = 0.85 * easeOut(span(time, 0, b.dark)) * out;
    this.spot.alpha = out;
    this.hint.alpha = 0.8 * span(time, 0, b.dark) * out;
    this.head.alpha = easeOut(span(time, 0.05, 0.3));
    // the stones one by one, each a short spin and spring; more than twelve share the same beat
    const each = Math.min(b.each, 1.2 / Math.max(1, this.stones.length));
    this.stones.forEach((c, i) => {
      const p = span(time, b.first + i * each, b.first + i * each + 0.35);
      c.scale.set(Math.max(0, backOut(p)));
      c.rotation = (1 - easeOut(p)) * 0.6;
    });
    if (this.gone) this.gone.alpha = easeOut(span(time, b.first + this.stones.length * each, b.first + this.stones.length * each + 0.3));
  }
}
