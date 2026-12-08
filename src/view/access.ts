// The access switches as the view reads them while drawing: the colourblind marks (kindMarks.ts)
// and the large text (ui.ts `label`). Set from the save when it loads and when a switch flips.

import type { SoundSave } from '../sim/soundSave';

/** How much bigger the large text draws the small words, and the size it starts at. */
export const BIG_TEXT = 1.2;
/** Words this size and up (view units) are headings and numbers big enough already. */
export const BIG_TEXT_UNDER = 44;

export const access = { colorblind: false, bigText: false };

/** Takes the switches from the save. */
export function applyAccess(s: Pick<SoundSave, 'colorblind' | 'bigText'>): void {
  access.colorblind = s.colorblind;
  access.bigText = s.bigText;
}

/** The size small words `size` across draw at: larger with the large text on, never past the
 *  size where the headings start. */
export function textSize(size: number): number {
  if (!access.bigText || size >= BIG_TEXT_UNDER) return size;
  return Math.min(BIG_TEXT_UNDER, Math.round(size * BIG_TEXT));
}
