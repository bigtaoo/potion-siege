// The battle's speed button: ×1, ×2, ×3, a tap moving to the next. It only runs more of the same
// fixed logic steps a frame (view/fixedStep.ts), so a battle plays out the same at any speed and
// its replay holds no speed. Each battle starts at ×1; never in the very first battle, which
// teaches the field at its own pace.

import type { BattleSetup, MetaSave } from '../sim/meta';
import { stageStars } from '../sim/stars';

/** The speeds the button steps through, slowest first. */
export const SPEEDS = [1, 2, 3] as const;
export type Speed = (typeof SPEEDS)[number];

/** The speed after `s`: the fastest wraps back to ×1. */
export function nextSpeed(s: Speed): Speed {
  return SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length];
}

/** The speed button shows in any battle but the player's first (stages, hard, endless, the daily
 *  challenge alike: the speed changes no outcome). */
export function canHurry(m: MetaSave): boolean {
  return m.runs > 0;
}

/** A stage battle the player has won before, on the same mode: where the speed button's tip
 *  first comes up (battleTips.ts), on a replay the player most wants faster. Never endless. */
export function wonBefore(m: MetaSave, s: BattleSetup): boolean {
  if (s.endless) return false;
  return s.hard ? stageStars(m, s.stage, true) > 0 : s.stage <= m.cleared;
}
