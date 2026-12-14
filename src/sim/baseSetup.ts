// The setup of a battle without any progress. Out of battleSetup.ts, which the save's schema
// (metaSchema.ts) loads through the challenge: built from a new save, it would load the schema
// back, and a module on an import cycle can be handed out half built by vitest's module runner
// while another import chain is loading it.

import { battleSetup, type BattleSetup } from './battleSetup';
import { newMeta } from './metaSchema';

let base: BattleSetup | undefined;

/** Stage 1, nothing upgraded. Built on first use and kept, the same object every time. meta.ts
 *  builds it as it loads, which is when it was always built for the callers outside the sim. */
export function baseSetup(): BattleSetup {
  return (base ??= battleSetup(newMeta(), 1));
}
