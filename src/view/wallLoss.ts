// The wall's losses (visual-polish-plan A.2): the tube's potion alone says how much of the wall is
// left, so there are no numbers across it; when the wall loses some, a short red number pops up
// beside the tube where its potion ends, rises a little and fades. The blows of a few moments add
// up into one number, so a horde at the wall does not fill the field with them.

import { type BitmapText, Container, type Text } from 'pixi.js';
import { numeralLabel } from './battleView/numerals';
import { numeral, P } from './kit';

/** Losses closer together than this add up into one number. */
const GATHER = 0.25;
/** How long a number shows, and how far it rises meanwhile. */
const LIFE = 0.9;
const RISE = 34;
const SIZE = 40;
const POOL = 4;

interface Pop {
  text: BitmapText | Text;
  age: number;
  sum: number;
}

export class WallLoss extends Container {
  private readonly pops: Pop[] = [];
  private shown = -1;
  /** The pop the next loss within GATHER adds to. */
  private open: Pop | null = null;
  /** The numbers' size on a small board (BattleView's legible); the positions stay as given. */
  private k = 1;

  constructor() {
    super();
    this.eventMode = 'none';
    for (let i = 0; i < POOL; i++) {
      // drawn twice over: a small board shows them bigger, and they pop up a quarter more
      const text = numeralLabel('wallLoss', SIZE, { fill: P.red, ...numeral(SIZE) }, 2);
      text.visible = false;
      this.pops.push({ text, age: LIFE, sum: 0 });
      this.addChild(text);
    }
  }

  /** The wall at `hp` (whole points): a drop pops a number at (x, y), the end of the tube's potion,
   *  rising along -y; `turned`, on a field turned on its side, the words turned to read upright. */
  update(hp: number, x: number, y: number, turned: boolean, dt: number): void {
    const lost = this.shown < 0 ? 0 : this.shown - hp;
    this.shown = hp;
    if (this.open && this.open.age >= GATHER) this.open = null;
    if (lost > 0) {
      const p = this.open ?? this.oldest();
      if (p !== this.open) {
        p.sum = 0;
        p.age = 0;
        p.text.position.set(x, y);
        this.open = p;
      }
      p.sum += lost;
      p.text.text = `-${p.sum}`;
      p.text.visible = true;
    }
    for (const p of this.pops) {
      if (!p.text.visible) continue;
      p.age += dt;
      if (p.age >= LIFE) {
        p.text.visible = false;
        continue;
      }
      const k = p.age / LIFE;
      p.text.rotation = turned ? -Math.PI / 2 : 0;
      // rises away from the wall: up the board, or along the turned field's own up
      const rise = RISE * (1 - (1 - k) * (1 - k));
      p.text.pivot.set(0, rise / this.k);
      p.text.alpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      // a short pop as it comes up
      p.text.scale.set(this.k * (1 + 0.25 * Math.max(0, 1 - p.age / 0.12)));
    }
  }

  /** Draws the numbers `k` times their size. */
  legible(k: number): void {
    this.k = k;
  }

  /** A new battle: no numbers, and no drop from the last one's wall. */
  reset(): void {
    this.shown = -1;
    this.open = null;
    for (const p of this.pops) (p.text.visible = false), (p.age = LIFE);
  }

  private oldest(): Pop {
    return this.pops.reduce((a, b) => (b.age > a.age ? b : a));
  }
}
