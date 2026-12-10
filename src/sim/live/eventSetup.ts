// An event's battle (§2.2), one setup per template, and the wave its run is won at:
// - lineup: the event's four potions, all at its level, on its stage; nothing of the player's own
//   (levels, workshop, runes, cards, talents) counts, so every player fights the same battle;
// - tower: the endless field with the player's own potions, under the event's challenge rules
//   and `hpScale`; reaching `floors` wins;
// - rush: the player's own battle on the event's stage with a boss in every wave up to `waves`.
// A run ends won once the wave after its cap starts (the cap's boss is down by then: the next wave
// waits for it, spawn.ts), or as a stage ends when the cap is the stage's last wave. Nothing here
// touches the sim's rules, so replays and REPLAY_VERSION stay as they are.

import { battleSetup, type BattleModifiers, type BattleSetup } from '../battleSetup';
import { challengeSetup, type ModifierId } from '../challenge';
import { newMeta, type MetaSave } from '../metaSchema';
import { hash, Rng } from '../rng';
import { BALANCE, HERO_KINDS, type HeroKind } from '../types';
import { waveCount } from '../waves';
import type { LiveEvent } from './events';

interface LineupParams { heroes: HeroKind[]; level: number; stage: number; waves: number }
interface TowerParams { rules: ModifierId[]; hpScale: number; floors: number }
interface RushParams { stage: number; waves: number }

/** The modifiers of a stage without any. */
const PLAIN: BattleModifiers = { enemySpeed: 1, summonCost: 1, waveGold: 1, killGold: 1, crit: 0, bossWaves: [], banned: [] };

/** The fixed lineup's battle: a fresh save with the event's potions at its level. */
export function lineupSetup(p: LineupParams): BattleSetup {
  const m = newMeta();
  for (const k of p.heroes) m.heroes[k] = p.level;
  m.lineup = HERO_KINDS.filter((k) => p.heroes.includes(k));
  return { ...battleSetup(m, p.stage), goal: undefined };
}

/** The tower under the event's rules: the endless field, as tough as endless times `hpScale`.
 *  The trial potion is the same for everyone in one event. */
export function towerEventSetup(m: MetaSave, id: string, p: TowerParams): BattleSetup {
  const E = BALANCE.endless;
  const seed = hash(`event:${id}`);
  const trial = p.rules.includes('trial') ? new Rng(seed).pick(HERO_KINDS) : null;
  const s = challengeSetup(m, { day: '', seed, stage: E.stage, mods: p.rules, trial });
  return { ...s, enemyHp: s.enemyHp * E.hpScale * p.hpScale, endless: true };
}

/** The boss rush: the player's own battle on the stage, a boss in each of the first `waves`. */
export function rushSetup(m: MetaSave, p: RushParams): BattleSetup {
  const s = battleSetup(m, p.stage);
  const n = rushWaves(p);
  const bossWaves = Array.from({ length: n }, (_, i) => i + 1);
  return { ...s, goal: undefined, modifiers: { ...(s.modifiers ?? PLAIN), bossWaves } };
}

const rushWaves = (p: RushParams): number => Math.min(p.waves, waveCount(p.stage));

/** The battle of event `e` for save `m`. */
export function eventSetup(m: MetaSave, e: LiveEvent): BattleSetup {
  const p = e.params as unknown;
  if (e.kind === 'lineup') return lineupSetup(p as LineupParams);
  if (e.kind === 'tower') return towerEventSetup(m, e.id, p as TowerParams);
  return rushSetup(m, p as RushParams);
}

/** The wave whose end wins the run: the tower's floors, else the event's waves within the stage's. */
export function capOf(e: LiveEvent): number {
  const p = e.params as Record<string, number>;
  if (e.kind === 'tower') return p.floors;
  return Math.min(p.waves, waveCount(p.stage));
}
