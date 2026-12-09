// The new army of chapters 2-5 (the drill mole, the shield tortoise, the stilt mortar, the brass
// egg and its mites) and the stage goals (hold, escort, beacon) live in a lazy chunk, sim/army,
// which fills in these hooks when it loads (ref/design/s16-enemies-goals.md). The main chunk only
// calls them: chapter 1 never needs them, and with none of the new kinds on the field and no goal
// they are never called at all. A battle that needs them and finds them missing throws rather
// than play a different battle than its replay.

import type { Battle } from './battle';
import type { BattleSetup } from './battleSetup';
import type { Enemy, EnemyKind, HeroKind } from './types';
import type { Spawn } from './waves';

export type GoalId = 'hold' | 'escort' | 'beacon';

/** A goal's running state; the view reads it for its HUD. */
export interface GoalState {
  id: GoalId;
  /** Hold: ticks left. Escort: the cart's place down the road, permille. Beacon: ticks since
   *  its last replay of the last wave. */
  left: number;
  /** Hold and beacon: how many times the waves came again. */
  rep?: number;
  /** Escort: the cart's hit points and its most, FP. */
  hp?: number;
  max?: number;
  /** Escort: where the cart is, FP. */
  x?: number;
  y?: number;
}

export interface ArmyHooks {
  /** Turns some of a planned wave into the new kinds and adds the mortars (sorted by time). */
  plan(spawns: Spawn[], wave: number, stage: number, endless: boolean, hpOf: (kind: EnemyKind) => number, span: number): void;
  /** Adds the new kinds that can come in a wave to the forecast. */
  kinds(kinds: EnemyKind[], wave: number, stage: number, endless: boolean): void;
  /** Sets up a new enemy of the army as it comes on. */
  spawn(b: Battle, e: Enemy): void;
  /** One tick of an army enemy or of anything in a goal battle; true when it moved itself. */
  tick(b: Battle, e: Enemy): boolean;
  /** Damage on a plated enemy: what is left for its body. */
  plate(b: Battle, e: Enemy, damage: number, by: HeroKind | undefined, dot: boolean): number;
  /** An army enemy is gone (killed or crumbled). */
  died(b: Battle, e: Enemy): void;
  /** The order a goal battle's potions look at the enemies in. */
  front(b: Battle, list: Enemy[]): Enemy[];
  /** A goal battle's state at its start. */
  goal(b: Battle): GoalState;
  /** A goal battle's waves for this tick; replaces stepWaves. */
  waves(b: Battle): void;
  /** Whether a goal battle is won (true), lost (false) or still on (null), the wall still up. */
  end(b: Battle): boolean | null;
}

export const ARMY: { on: ArmyHooks | null } = { on: null };

/** The goal of each goal stage: the fifth and ninth of chapters 2-5. */
export const GOAL_STAGES: Readonly<Record<number, GoalId>> = {
  15: 'hold', 19: 'escort', 25: 'beacon', 29: 'hold', 35: 'escort', 39: 'beacon', 45: 'hold', 49: 'escort',
};

/** Where each new kind debuts (wave 2 of its chapter's second stage), and the stage and wave it
 *  comes for good from. */
export const ARMY_FROM: Readonly<Partial<Record<EnemyKind, { debut: number; stage: number; wave: number }>>> = {
  mole: { debut: 12, stage: 13, wave: 2 },
  shield: { debut: 22, stage: 23, wave: 2 },
  mortar: { debut: 32, stage: 33, wave: 3 },
  egg: { debut: 42, stage: 43, wave: 2 },
  mite: { debut: 42, stage: 43, wave: 2 },
};

/** Whether a battle set up so can meet the army: past chapter 1, or endless. */
export function needsArmy(setup: Pick<BattleSetup, 'stage' | 'endless'>): boolean {
  return setup.stage > 10 || !!setup.endless;
}

/** Loads the army's chunk; the game awaits it before such a battle. */
export const loadArmy = (): Promise<unknown> => import('./army');
