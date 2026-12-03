// Readout plates behind the HUD's top words (audit V3, visual-polish-plan A.2): the wave, the
// stage and the gold with its coin sit on see-through walnut in a thin brass rim (kit readout),
// readable over whatever walks under them, a chapter's bright field or a boss at the top of the
// board, upright and on a field turned on its side alike.
import { Graphics, type Text } from 'pixi.js';
import { readout } from './kit';

/** A plate's width grows in steps of this, so a count ticking up does not redraw it each time. */
const STEP = 24;
const PAD_X = 22;
const PAD_Y = 8;

/** A span on the HUD a plate goes behind: a text, or a text with its coin at `coin`; `bump`, the
 *  scale a number's bump (kit Bump) has it at now, so the plate keeps the size of the number at rest. */
export interface PlateSpan {
  text: Text;
  coin?: { x: number; y: number; r: number };
  bump?: number;
}

export class HudPlates extends Graphics {
  private drawn = '';

  /** Redraws the plates when one of the spans moved, grew or changed its words. */
  fit(spans: readonly PlateSpan[]): void {
    const boxes = spans.flatMap((s) => (s.text.visible && s.text.text !== '' ? [box(s)] : []));
    const key = boxes.map((b) => b.map(Math.round).join(',')).join(' ');
    if (key === this.drawn) return;
    this.drawn = key;
    this.clear();
    for (const [x, y, w, h] of boxes) readout(this, x, y, w, h);
  }
}

/** A span's plate: x, y, w, h. */
function box({ text, coin, bump = 1 }: PlateSpan): [number, number, number, number] {
  const w = text.width / bump;
  const h = text.height / bump;
  let left = text.x - text.anchor.x * w;
  let right = left + w;
  let top = text.y - text.anchor.y * h;
  let bottom = top + h;
  if (coin) {
    left = Math.min(left, coin.x - coin.r);
    right = Math.max(right, coin.x + coin.r);
    top = Math.min(top, coin.y - coin.r);
    bottom = Math.max(bottom, coin.y + coin.r);
  }
  const pw = Math.ceil((right - left + 2 * PAD_X) / STEP) * STEP;
  // the extra width goes on the side the words grow toward
  const x = text.anchor.x < 0.25 ? left - PAD_X : text.anchor.x > 0.75 ? right + PAD_X - pw : (left + right - pw) / 2;
  return [x, top - PAD_Y, pw, bottom - top + 2 * PAD_Y];
}
