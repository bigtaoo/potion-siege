// The new potions of S18 (tide, stone, umbra: ref/design/s18-units-batch1.md) live in a lazy chunk,
// sim/kinds2, which fills in these hooks when it loads, as the army does (armyHooks.ts): their
// shots, their statuses, their eight reactions, their targets, cards and talents. The main chunk
// only calls them, and only for those potions or an enemy one of them has hit (Enemy.k2). A battle
// with one of them in its lineup and the chunk missing throws rather than play another battle.

import type { Battle } from './battle';
import type { BattleSetup } from './battleSetup';
import type { TargetPick } from './targetPick';
import type { Enemy, Hero, HeroKind, Projectile } from './types';

export const KINDS2_IDS = ['tide', 'stone', 'umbra', 'amber', 'comet', 'charm'] as const;
export type Kind2 = (typeof KINDS2_IDS)[number];

/** A table every older kind fills and S18's three join when their chunk loads (view/kinds2). */
export type ByKind<T> = Record<Exclude<HeroKind, Kind2>, T> & Partial<Record<Kind2, T>>;

export function isKind2(kind: HeroKind): kind is Kind2 {
  return (KINDS2_IDS as readonly HeroKind[]).includes(kind);
}

/** What the new potions left on an enemy, in ticks (hex also its permille of damage taken). */
export interface K2State {
  soak: number;
  earth: number;
  hex: number;
  hexTime: number;
  stun: number;
  blind: number;
  /** Ticks before stone's tremor can daze this boss again. */
  tremor: number;
  /** Blighted (umbra on poison): its poison passes on when it dies. */
  blight: boolean;
  /** Batch 2's, in ticks but for `once` and `heart`: amber's resin and the gild on it, comet's
   *  dust, the charm and whether it ever had one, the hold of one a charmed one walks into, and
   *  the heartbreak's FP damage it bursts with when its charm ends. */
  resin?: number;
  gild?: number;
  dust?: number;
  charm?: number;
  once?: boolean;
  hold?: number;
  heart?: number;
  /** A charm that came over from one that died (the charm's talent): it jumps no further. */
  jumped?: boolean;
}

/** Mud, magma and the comet's crater on the road (FP position and radius, ticks left; magma burns
 *  `dps` FP a second). */
export interface K2Pool {
  kind: 'mud' | 'magma' | 'crater';
  x: number;
  y: number;
  radius: number;
  time: number;
  dps: number;
}

/** A quake still to come: stone's aftershock. */
export interface K2Later {
  at: number;
  x: number;
  y: number;
  radius: number;
  damage: number;
  /** The throw's target, who took the whole of the first. */
  targetId: number;
}

/** The battle's part of the new potions: what lies on the road and what is still to come. */
export interface K2Battle {
  pools: K2Pool[];
  later: K2Later[];
  /** Amber's aura: each slot's shot interval in permille (absent: 1000), worked out each tick. */
  aura?: number[];
  /** Amber's resonance talent: what multiplies the reactions each kind beside it sets off. */
  tune?: Partial<Record<HeroKind, number>>;
}

export interface Kinds2Hooks {
  /** A hero of a new kind throws at `target` (its throw count, the surge, the boulder, the split). */
  fire(b: Battle, h: Hero, target: Enemy, pick: TargetPick): void;
  /** A new potion's shot lands (wave, quake, hex); `target` null when it is gone or underground. */
  hit(b: Battle, p: Projectile, target: Enemy | null): void;
  /** Whom a new potion throws at, the danger at the wall already looked at. */
  pick(t: TargetPick, b: Battle, kind: Kind2): Enemy;
  /** A hit by `by` lands on `e`: the reactions with the new elements. True when it set one off. */
  react(b: Battle, e: Enemy, by: HeroKind, damage: number): boolean;
  /** The ground (mud, magma) and the later quakes, once a tick before the enemies move. */
  step(b: Battle): void;
  /** One tick of an enemy a new potion hit; true when it stands (stunned, blinded). */
  tick(b: Battle, e: Enemy): boolean;
  /** An enemy a new potion hit is gone. */
  died(b: Battle, e: Enemy): void;
}

export const KINDS2: { on: Kinds2Hooks | null } = { on: null };

/** Whether a battle set up so fields one of the new potions. */
export function needsKinds2(setup: Pick<BattleSetup, 'lineup'>): boolean {
  return setup.lineup.some(isKind2);
}

