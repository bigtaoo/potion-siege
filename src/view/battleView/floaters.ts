// The gold and the notes that float up over the battle and fade; hidden ones are reused. Numbers
// are bitmap text (numerals.ts), one font a colour; words are canvas Text.

import { BitmapText, Container, type Text } from 'pixi.js';
import { aside, isLand } from '../landView';
import { label } from '../ui';
import { bounce } from './floaterPop';
import { isNumeral, numeralFont, numeralText } from './numerals';

const SIZE = 40;
/** The most a note is scaled up: numbers' glyphs are drawn this much over. */
const MAX_SIZE = 2;

export class Floaters extends Container {
  /** The notes bouncing as they appear: their size and seconds since. */
  private readonly pops = new Map<Container, { size: number; age: number }>();

  /** A note floating up from (x, y) and fading, on a hidden one when there is one; at most 31.
   *  `size` scales it up for a note that matters more; a `pop` one bounces as it appears. */
  show(text: string, x: number, y: number, color: number, size = 1, pop = false): void {
    const font = isNumeral(text) ? numeralFont(`floater${color}`, SIZE, { fill: color }, MAX_SIZE) : null;
    const numeral = font !== null;
    let shown = 0;
    let free: Text | BitmapText | null = null;
    for (const f of this.children as (Text | BitmapText)[]) {
      if (f.visible) shown++;
      else if (!free && f instanceof BitmapText === numeral) free = f;
    }
    if (shown > 30) return;
    if (font) {
      if (!free) free = numeralText(font, SIZE);
      else if (free.style.fontFamily !== font) free.style.fontFamily = font;
    } else if (!free) free = label(text, SIZE, { fill: color });
    else if (free.style.fill !== color) free.style.fill = color;
    if (free.text !== text) free.text = text;
    free.alpha = 1;
    free.visible = true;
    const p = aside(x, y, 0, -30);
    free.position.set(p.x, p.y);
    free.scale.set(pop ? size * bounce(0) : size);
    if (pop) this.pops.set(free, { size, age: 0 });
    else this.pops.delete(free);
    // the newest on top, as when each was new
    this.addChild(free);
  }

  /** Moves the notes up and fades them, `dt` seconds on. */
  update(dt: number): void {
    for (const f of this.children) {
      if (!f.visible) continue;
      // up the screen
      if (isLand()) f.x -= 120 * dt;
      else f.y -= 120 * dt;
      f.alpha -= dt * 1.2;
      if (f.alpha <= 0) f.visible = false;
      const pop = this.pops.get(f);
      if (pop) {
        pop.age += dt;
        f.scale.set(pop.size * bounce(pop.age));
      }
    }
  }

  hideAll(): void {
    for (const f of this.children) f.visible = false;
    this.pops.clear();
  }
}
