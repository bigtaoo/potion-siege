// The army's own drawing (view/army, a lazy chunk game/armyLoad.ts loads with sim/army) fills this
// hook in: its effects, the mole's mound, the tortoise's shield, the cart and the beacon, and the
// goal's line on the HUD. Until then nothing on the field needs it.

import type { Graphics, Text } from 'pixi.js';
import type { Battle } from '../sim/battle';
import type { BattleEvent } from '../sim/types';
import type { FxLayer } from './battleView/fxLayer';

export interface ArmyView {
  /** One of the army's battle events, drawn on `fx`. */
  event(fx: FxLayer, ev: BattleEvent): void;
  /** The frame's army parts, `alpha` of the way through the last tick at view time `now`
   *  (seconds): over the art on `w`, under it on `u`. */
  draw(b: Battle, alpha: number, now: number, w: Graphics, u: Graphics): void;
  /** A goal battle's line where the wave's goes, and its goal said once; false leaves the wave. */
  wave(b: Battle, text: Text, note: (text: string, seconds: number) => void): boolean;
  /** A goal stage's name and what it asks, for the stage card before the battle; null on others. */
  goal(stage: number): string | null;
}

export const ARMY_VIEW: { on: ArmyView | null } = { on: null };
