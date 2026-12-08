// The HUD's hint banner (Hud.ts): cream words on a readout plate under the wave line, the opening
// hint for a battle's first HINT_SECONDS, or a word on what to do while the board points at a pair.

import { Container, Graphics } from 'pixi.js';
import { t } from '../i18n';
import { P, readout } from './kit';
import { label } from './ui';
import { DESIGN_W } from './viewport';

export const HINT_SECONDS = 25;
/** The banner's top at 1x: a clear gap under the wave line's plates, which end near 110. */
const TOP = 134;
/** How far in from the board's right edge the speed button's medal reaches at 1x (Hud.ts: centre
 *  62 in, radius 44), plus a gap; a plate beside it stops short of this. */
const BUTTON_IN = 62 + 44 + 14;

export class HintBox extends Container {
  readonly words = label(t('hint'), 46, { fill: P.cream, stroke: { color: P.line, width: 6 }, wordWrap: true, wordWrapWidth: 860, breakWords: true, align: 'center', lineHeight: 60 });
  private readonly plate = new Graphics();
  private size = '';
  private k = 1;
  private top = 1;
  private clear = false;

  constructor() {
    super();
    // hung from its top, under the wave line, so a bigger hint grows down the field
    this.words.anchor.set(0.5, 0);
    this.position.set(DESIGN_W / 2, TOP);
    this.addChild(this.plate, this.words);
  }

  /** Grown by `k` for a small board, wrapped narrower to stay on it; `top`: the top line's growth;
   *  `clear`: the speed button shows at the board's right edge, beside the plate, which keeps off it. */
  legible(k: number, top: number, clear = this.clear): void {
    [this.k, this.top, this.clear] = [k, top, clear];
    const s = Math.min(k, 1.3);
    this.scale.set(s);
    // the top line's plates, centred on y 60, reach about 50 lower for each 1 of `top`
    this.y = TOP + (top - 1) * 50;
    const wrap = 940 / s - 80;
    // the plate (words + 64) centred on the board, its half no wider than the room left of the button
    this.words.style.wordWrapWidth = clear ? Math.min(wrap, (DESIGN_W - 2 * BUTTON_IN * top) / s - 64) : wrap;
  }

  /** The speed button shows (`on`) or not, beside the plate: the words wrap to keep off it. */
  clearOf(on: boolean): void {
    if (on !== this.clear) this.legible(this.k, this.top, on);
  }

  /** The banner `seconds` into the battle: the opening hint while `opening`, or the full grid's
   *  word while the board is `pointing` at a pair (not for a `veteran`); never over `blocked`
   *  (a challenge's chips). */
  update(seconds: number, opening: boolean, pointing: boolean, full: boolean, veteran: boolean, blocked: boolean): void {
    const first = opening && seconds < HINT_SECONDS;
    this.visible = ((pointing && !veteran) || first) && !blocked;
    const words = pointing && full ? t('full.hint') : t('hint');
    if (this.words.text !== words) this.words.text = words;
    if (this.visible) this.fit();
    // the opening one fades out over its last second
    this.alpha = pointing ? 1 : Math.min(1, HINT_SECONDS - seconds);
  }

  /** The plate around the words, drawn again when they wrap differently. */
  private fit(): void {
    const w = this.words.width + 64;
    const h = this.words.height + 30;
    const size = `${Math.round(w)}x${Math.round(h)}`;
    if (size === this.size) return;
    this.size = size;
    this.words.y = 15;
    readout(this.plate.clear(), -w / 2, 0, w, h);
  }
}
