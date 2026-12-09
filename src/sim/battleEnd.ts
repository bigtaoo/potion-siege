// How a battle ends, and what it needs of the army's lazy chunk to start (armyHooks.ts): a stage
// is won once its last wave is all down, a goal stage when its goal says so, and lost when the
// wall falls; endless mode is never won.

import { ARMY, needsArmy, type GoalState } from './armyHooks';
import type { Battle } from './battle';
import { KINDS2, needsKinds2 } from './kinds2Hooks';
import { waveCount } from './waves';

/** The goal of `b`'s setup, set up; throws when the battle could meet the new army and its chunk
 *  is not loaded, as it would play another battle than the one its replay names. */
export function armyStart(b: Battle): GoalState | null {
  if (needsArmy(b.setup) && !ARMY.on) throw new Error(`stage ${b.setup.stage}: the army chunk (sim/army) is not loaded`);
  if (needsKinds2(b.setup) && !KINDS2.on) throw new Error('the chunk of the new potions (sim/kinds2) is not loaded');
  return b.setup.goal ? ARMY.on!.goal(b) : null;
}

/** Won (true), lost (false) or still on (null), after the tick's steps. */
export function endOf(b: Battle): boolean | null {
  if (b.wall <= 0) return false;
  if (b.goal) return ARMY.on!.end(b);
  return !b.setup.endless && b.wave === waveCount(b.setup.stage) && b.pending.length === 0 && b.enemies.length + b.hatch.length === 0 ? true : null;
}
