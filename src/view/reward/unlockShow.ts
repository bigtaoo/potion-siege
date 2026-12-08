// A new potion's reveal, over the whole page: the page goes dark, light turns behind the spot,
// the potion's bottle springs up out of a flash with its name and its role under "New potion!",
// holds a moment and fades. Calm: no spin, spring or flash; it fades in and out.

import { Container, Graphics, type Text } from 'pixi.js';
import { t } from '../../i18n';
import type { HeroKind } from '../../sim/types';
import { HERO_COLORS, label } from '../ui';
import { bottle } from '../kit/icons';
import { P } from '../kit/palette';
import { rays } from './chestArt';
import { backOut, easeOut, Show, span } from './show';

/** The reveal's beats, in seconds: dark, bottle, words, fade. */
export const UNLOCK_BEATS = { dark: 0.25, bottle: [0.2, 0.62], words: [0.5, 0.8], fade: [2.05, 2.4] } as const;
export const UNLOCK_CALM = { in: 0.3, fade: [1.5, 1.8] } as const;

export class UnlockShow extends Show {
  readonly blocking = true;
  readonly length: number;
  private readonly shade = new Graphics();
  private readonly spot = new Container();
  private readonly glory: Graphics;
  private readonly ring = new Graphics();
  private readonly bottle: Container;
  private readonly head: Text;
  private readonly heroName: Text;
  private readonly role: Text;
  /** Where the name and the role stand once their words have slid in (layout). */
  private nameY = 320;
  private roleY = 420;
  private readonly hint: Text;

  constructor(
    readonly kind: HeroKind,
    private readonly calm: boolean,
  ) {
    super();
    this.label = 'unlockShow';
    const color = HERO_COLORS[kind];
    this.glory = rays(20, 620, color);
    this.ring.circle(0, 0, 230).fill({ color: 0xffffff, alpha: 0.85 });
    this.bottle = bottle(kind, 360);
    this.head = label(t('reveal.newPotion'), 84, { fill: P.brassLight, wordWrap: true, wordWrapWidth: 940 });
    this.heroName = label(t(`hero.${kind}`), 92, { fill: color, wordWrap: true, wordWrapWidth: 940 });
    this.role = label(t(`role.${kind}`), 50, { fill: P.soft, wordWrap: true, wordWrapWidth: 900 });
    this.hint = label(t('reveal.skip'), 34, { fill: P.soft });
    this.spot.addChild(this.glory, this.ring, this.bottle, this.head, this.heroName, this.role);
    this.addChild(this.shade, this.spot, this.hint);
    this.length = calm ? UNLOCK_CALM.fade[1] : UNLOCK_BEATS.fade[1];
    this.cues = [{ at: calm ? 0 : UNLOCK_BEATS.bottle[0], cue: 'unlock' }];
    this.layout(1080, 1920);
    this.draw(0);
  }

  override layout(w: number, h: number): void {
    this.shade.clear().rect(0, 0, w, h).fill(0x0b0806);
    this.spot.position.set(w / 2, h * 0.46);
    this.spot.scale.set(Math.min(1.2, w / 1080, h / 1500));
    // a long word wraps away from the bottle: the head grows up, the name and the role down
    const tall = (x: Text): number => x.getLocalBounds().height;
    this.head.position.set(0, -310 - tall(this.head) / 2);
    this.nameY = 265 + tall(this.heroName) / 2;
    this.roleY = this.nameY + tall(this.heroName) / 2 + 10 + tall(this.role) / 2;
    const roleEnd = this.roleY + tall(this.role) / 2;
    // under the potion's role, clear of the tab bar and the guide's hand
    this.hint.position.set(w / 2, h * 0.46 + this.spot.scale.y * Math.max(520, roleEnd + 70));
  }

  protected draw(time: number): void {
    if (this.calm) {
      const a = easeOut(span(time, 0, UNLOCK_CALM.in)) * (1 - span(time, UNLOCK_CALM.fade[0], UNLOCK_CALM.fade[1]));
      this.shade.alpha = 0.85 * a;
      this.spot.alpha = a;
      this.hint.alpha = 0.8 * a;
      this.ring.visible = false;
      this.glory.alpha = 0.6;
      return;
    }
    const b = UNLOCK_BEATS;
    const out = 1 - span(time, b.fade[0], b.fade[1]);
    this.shade.alpha = 0.85 * easeOut(span(time, 0, b.dark)) * out;
    this.spot.alpha = out;
    this.hint.alpha = 0.8 * span(time, 0, b.dark) * out;
    const pop = span(time, b.bottle[0], b.bottle[1]);
    this.bottle.scale.set(Math.max(0, backOut(pop)));
    this.bottle.rotation = (1 - easeOut(pop)) * -0.5;
    // a white flash where it comes out of, swelling and fading
    const flash = span(time, b.bottle[0], b.bottle[0] + 0.35);
    this.ring.alpha = flash > 0 && flash < 1 ? 1 - flash : 0;
    this.ring.scale.set(0.3 + 1.2 * flash);
    this.glory.alpha = 0.7 * easeOut(pop);
    this.glory.rotation = time * 0.5;
    const words = easeOut(span(time, b.words[0], b.words[1]));
    this.head.alpha = easeOut(span(time, 0.1, 0.4));
    this.head.scale.set(0.8 + 0.2 * backOut(span(time, 0.1, 0.4)));
    for (const [i, x] of [this.heroName, this.role].entries()) {
      x.alpha = words;
      x.y = (i === 0 ? this.nameY : this.roleY) + 40 * (1 - words);
    }
  }
}
