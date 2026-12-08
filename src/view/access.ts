// The access switches as the view reads them while drawing: the colourblind marks (kindMarks.ts)
// and the large text (ui.ts `label`). Set from the save when it loads and when a switch flips.

import type { Container, Text } from 'pixi.js';
import type { SoundSave } from '../sim/soundSave';

/** How much bigger the large text draws the small words, and the size it starts at. */
export const BIG_TEXT = 1.2;
/** Words this size and up (view units) are headings and numbers big enough already. */
export const BIG_TEXT_UNDER = 44;

export const access = { colorblind: false, bigText: false };

/** Takes the switches from the save; a flip of the large text redraws the labels under `root`. */
export function applyAccess(s: Pick<SoundSave, 'colorblind' | 'bigText'>, root?: Container): void {
  const flip = access.bigText !== s.bigText;
  access.colorblind = s.colorblind;
  access.bigText = s.bigText;
  if (flip && root) restyle(root);
}

/** The size small words `size` across draw at: larger with the large text on, never past the
 *  size where the headings start. */
export function textSize(size: number, big = access.bigText): number {
  if (!big || size >= BIG_TEXT_UNDER) return size;
  return Math.min(BIG_TEXT_UNDER, Math.round(size * BIG_TEXT));
}

/** The size each small label (ui.ts `label`) was asked for, so a flip of the switch can redraw the
 *  ones already on screen, which a Hud or a battle view keeps for good. */
const asked = new WeakMap<Text, number>();

/** Remembers `text` was asked for `size`, when large text would draw it bigger. */
export function askedSize(text: Text, size: number): void {
  if (size < BIG_TEXT_UNDER) asked.set(text, size);
}

/** Redraws the small labels under `root` at the switch's size now. A label whose size its owner
 *  set since (a card's words stepping down to fit) is left as it is: neither the size asked for
 *  nor its large size. */
export function restyle(root: Container): void {
  const size = asked.get(root as Text);
  if (size !== undefined) {
    const style = (root as Text).style;
    if (style.fontSize === size || style.fontSize === textSize(size, true)) style.fontSize = textSize(size);
  }
  for (const child of root.children) restyle(child);
}
