// The top line of the HUD on an upright board: the gold on the left, the wave in the middle and
// the stage on the right. A long wave ("Wave 21") next to a long stage ("Endless Mode") would
// run into it on a narrow phone, so the wave steps left out of the stage's way, and when the gold
// leaves it no room there either, the stage narrows.

import type { Text } from 'pixi.js';
import { DESIGN_W } from './viewport';

/** A plate's padding each side of its words (hudPlates.ts) and the gap between two plates. */
const PLATE_PAD = 22;
const STEP = 2 * PLATE_PAD + 14;

/** Places the centred `wave` between the left-anchored `gold` and the right-anchored `stage`, at
 *  `top`. Goes by the gold's and the wave's widths at rest (`goldBump` and `waveBump` the scale
 *  each number's bump has it at now), so a bump does not push the wave along. */
export function clearWords(gold: Text, wave: Text, stage: Text, top: number, goldBump = 1, waveBump = 1): void {
  stage.scale.set(top);
  const half = wave.width / waveBump / 2;
  const least = gold.x + gold.width / goldBump + STEP + half;
  const most = stage.x - stage.width - STEP - half;
  wave.x = Math.max(least, Math.min(DESIGN_W / 2, most));
  const over = wave.x + half + STEP - (stage.x - stage.width);
  if (over > 0) stage.scale.set(top * Math.max(0.5, 1 - over / stage.width));
}
