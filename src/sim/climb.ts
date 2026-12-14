// Where a save stands on the climb: the stages cleared and the one played next. Out of the save's
// schema (metaSchema.ts) so that the crystals (economy.ts) and the rebrew (rebrew.ts), which the
// schema itself loads, do not load it back: a module on an import cycle can be handed out half
// built by vitest's module runner while another import chain is loading it.

import type { MetaSave } from './metaSchema';
import { BALANCE } from './types';

/** A stage's first clear: the next one opens and is chosen. */
export function clearStage(m: MetaSave, stage: number): void {
  m.cleared = stage;
  m.stage = maxStage(m);
}

/** A rebrew starts the climb again from stage 1. */
export function restartClimb(m: MetaSave): void {
  m.cleared = 0;
  m.stage = 1;
}

/** The furthest stage open to play. */
export function maxStage(m: MetaSave): number {
  return Math.min(BALANCE.meta.stageCount, m.cleared + 1);
}
