// The new army of chapters 2-5 and the stage goals (sim/army) come in a lazy chunk with their
// drawing (view/army) and words (i18n/army): boot loads them alongside the home screen's code for a returning player and
// after the first frame for a new one, and a battle that needs them and finds them not in yet
// waits for them (app.ts newBattle). S18's tide, stone and umbra (sim/kinds2) ride along in the same
// load: a battle with one of them in its lineup waits for that chunk the same way.

import { ARMY, loadArmy, needsArmy } from '../sim/armyHooks';
import type { BattleSetup } from '../sim/battleSetup';
import { KINDS2, loadKinds2, needsKinds2 } from '../sim/kinds2Hooks';
import { ARMY_VIEW } from '../view/armyView';

let once: Promise<void> | null = null;

/** The army's code and words; a failed fetch (offline) is tried again on the next call. */
export function loadArmyAll(): Promise<void> {
  once ??= Promise.all([loadArmy(), loadKinds2(), import('../view/army'), import('../i18n/army').then((m) => m.loadArmyWords())]).then(
    () => {},
    (err: unknown) => {
      once = null;
      throw err;
    },
  );
  return once;
}

/** Whether the army's code and its drawing are in, and the new potions' code. */
export function armyIn(): boolean {
  return !!ARMY.on && !!ARMY_VIEW.on && !!KINDS2.on;
}

/** Whether a battle set up so has to wait for the army's chunk first. */
export function waitsForArmy(setup: Pick<BattleSetup, 'stage' | 'endless'> & Partial<Pick<BattleSetup, 'lineup'>>): boolean {
  return (needsArmy(setup) || (!!setup.lineup && needsKinds2({ lineup: setup.lineup }))) && !armyIn();
}
