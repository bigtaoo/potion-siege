// The chest show, for the shop's free chest, a chapter's chest and a star chest alike: the page
// dims, the chest drops in and shakes, the lid flies open in a flash of light, "+N" rolls up
// over it and the crystals fly out into the purse. Calm (less motion asked for): no drop, shake,
// spin or flight; the chest fades in, opens, and the numbers count.

import { Container, Graphics, type Text } from 'pixi.js';
import { t } from '../../i18n';
import { label } from '../ui';
import { P } from '../kit/palette';
import { CHEST, chestParts, rays, type ChestKind, type ChestParts } from './chestArt';
import { GemFlight, rolled } from './gemFlight';
import { backOut, easeOut, Show, span, type PurseTarget } from './show';

/** The full show's beats, in seconds: drop, shake, lid, "+N", crystals out, fade. */
export const CHEST_BEATS = { drop: 0.28, shake: [0.3, 0.86], open: [0.86, 1.04], gain: 0.94, fly: 1.08, fade: [2.12, 2.42] } as const;
/** The calm show's: fade in, lid, count, fade out. */
export const CALM_BEATS = { in: 0.2, open: [0.28, 0.42], gain: 0.36, fly: 0.42, fade: [1.62, 1.9] } as const;

/** The title over the chest: the shop's free chest, the chapter's, the stars'. */
export function chestTitle(kind: ChestKind): string {
  return kind === 'free' ? t('store.chest.name') : kind === 'chapter' ? t('chapter.chest') : t('reveal.starChest');
}

export class ChestShow extends Show {
  readonly blocking = true;
  readonly length: number;
  private readonly shade = new Graphics();
  private readonly glory = rays(16, 520);
  private readonly flash = new Graphics();
  private readonly chest: ChestParts;
  private readonly stage = new Container();
  private readonly title: Text;
  private readonly gainText: Text;
  private readonly hint: Text;
  private readonly gems: GemFlight;
  private w = 1080;
  private h = 1920;

  constructor(
    kind: ChestKind,
    private readonly gain: number,
    target: PurseTarget | null,
    private readonly calm: boolean,
  ) {
    super();
    this.label = 'chestShow';
    this.chest = chestParts(kind);
    this.title = label(chestTitle(kind), 72, { fill: P.brassLight, wordWrap: true, wordWrapWidth: 900 });
    this.gainText = label(t('reward', { n: gain }), 120, { fill: P.cream });
    this.hint = label(t('reveal.skip'), 34, { fill: P.soft });
    this.gems = new GemFlight(gain, target, !calm, 30);
    this.flash.circle(0, 0, 200).fill({ color: 0xffffff, alpha: 0.9 });
    this.stage.addChild(this.glory, this.chest.root, this.flash, this.title, this.gainText);
    this.addChild(this.shade, this.stage, this.hint, this.gems);
    const b = calm ? CALM_BEATS : CHEST_BEATS;
    this.length = b.fade[1];
    this.cues = calm
      ? [{ at: CALM_BEATS.open[0], cue: 'chestOpen' }, { at: CALM_BEATS.fly, cue: 'gain' }]
      : [
          { at: CHEST_BEATS.shake[0], cue: 'chestShake' },
          { at: CHEST_BEATS.open[0], cue: 'chestOpen' },
          { at: CHEST_BEATS.fly, cue: 'gain' },
        ];
    this.layout(this.w, this.h);
    this.draw(0);
  }

  override layout(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.shade.clear().rect(0, 0, w, h).fill(P.shade);
    this.stage.position.set(w / 2, h * 0.5);
    this.stage.scale.set(Math.min(1.5, (w * 0.8) / (CHEST.w * 2)));
    // a title wrapped to two lines grows up, clear of the gain under it
    this.title.position.set(0, -CHEST.lid - 185 - this.title.getLocalBounds().height / 2);
    this.gainText.position.set(0, -CHEST.lid - 90);
    // under the chest, clear of the tab bar and the guide's hand
    this.hint.position.set(w / 2, h * 0.5 + this.stage.scale.y * (CHEST.body + 80));
  }

  protected draw(time: number): void {
    const calm = this.calm;
    const b = calm ? CALM_BEATS : CHEST_BEATS;
    const out = 1 - span(time, b.fade[0], b.fade[1]);
    const into = calm ? easeOut(span(time, 0, CALM_BEATS.in)) : easeOut(span(time, 0, 0.2));
    // the page dims, and comes back as the crystals reach the purse
    this.shade.alpha = 0.62 * into * (calm ? out : 1 - span(time, 1.5, 2.05));
    this.stage.alpha = calm ? into * out : out;
    this.hint.alpha = 0.8 * into * out;
    const root = this.chest.root;
    if (calm) {
      root.position.set(0, 0);
      root.rotation = 0;
    } else {
      const drop = span(time, 0, CHEST_BEATS.drop);
      root.position.set(0, -420 * (1 - backOut(drop)));
      // a shake that grows toward the opening
      const [s0, s1] = CHEST_BEATS.shake;
      const shaking = time >= s0 && time < s1 ? span(time, s0, s1) : 0;
      root.rotation = Math.sin(time * 46) * 0.07 * shaking;
      root.x = Math.sin(time * 61) * 9 * shaking;
      root.scale.set(1 + 0.05 * shaking);
    }
    // the lid: it folds back (shorter), lifts, and the light inside comes up
    const open = easeOut(span(time, b.open[0], b.open[1]));
    this.chest.lid.scale.y = 1 - 0.7 * open;
    this.chest.lid.y = -26 * open;
    this.chest.glow.alpha = open;
    this.glory.alpha = 0.85 * open;
    this.glory.rotation = calm ? 0 : time * 0.6;
    this.glory.scale.set(calm ? 1 : 0.6 + 0.4 * open);
    const flash = calm ? 0 : span(time, CHEST_BEATS.open[0], CHEST_BEATS.open[0] + 0.3);
    this.flash.alpha = flash > 0 && flash < 1 ? 1 - flash : 0;
    this.flash.scale.set(0.4 + 1.6 * flash);
    this.title.alpha = calm ? 1 : easeOut(span(time, 0.1, 0.35));
    // "+N" pops over the chest and counts up from 0
    const g = span(time, b.gain, b.gain + 0.5);
    this.gainText.visible = time >= b.gain;
    this.gainText.scale.set(calm ? 1 : 0.4 + 0.6 * backOut(Math.min(1, g * 2)));
    this.gainText.text = t('reward', { n: rolled(0, this.gain, g) });
    // the crystals, out of the chest's mouth (in this show's own units)
    const mouth = this.stage.toGlobal({ x: 0, y: -10 });
    this.gems.draw(time - b.fly, this.toLocal(mouth));
    if (time >= this.length) this.gems.settle();
  }
}
