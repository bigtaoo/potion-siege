// The new army of chapters 2-5 and the stage goals (sim/army) come in a lazy chunk with their
// words (i18n/army): boot loads them alongside the home screen's code for a returning player and
// after the first frame for a new one, and a battle that needs them and finds them not in yet
// waits for them (app.ts newBattle).

import { ARMY, loadArmy, needsArmy } from '../sim/armyHooks';
import type { BattleSetup } from '../sim/battleSetup';

let once: Promise<void> | null = null;

/** The army's code and words; a failed fetch (offline) is tried again on the next call. */
export function loadArmyAll(): Promise<void> {
  once ??= Promise.all([loadArmy(), import('../i18n/army').then((m) => m.loadArmyWords())]).then(
    () => {},
    (err: unknown) => {
      once = null;
      throw err;
    },
  );
  return once;
}

/** Whether a battle set up so has to wait for the army's chunk first. */
export function waitsForArmy(setup: Pick<BattleSetup, 'stage' | 'endless'>): boolean {
  return needsArmy(setup) && !ARMY.on;
}
