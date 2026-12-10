// What a battle is set up with, from the save: the stage's enemy hit points, the potions' damage
// by level and the lab, the workshop's wall and start gold, and what the stage's chapter, the
// reactions' mastery, the talents and the rebrew perks bring.

import { GOAL_STAGES, type GoalId } from './armyHooks';
import { stageModifiers } from './chapters';
import { workshopValue } from './economy';
import { newMeta, type MetaSave } from './metaSchema';
import { masteryOf } from './reactionPower';
import { perkOf } from './rebrew';
import { activeRemote, type RemoteInEffect } from './remote';
import { battleRunes } from './runeSave';
import type { SkillId } from './skills';
import { battleTalents, type TalentPicks } from './talents';
import { BALANCE, type HeroKind, type ReactionId } from './types';
import type { WaveMods } from './waves';

/** What a battle is set up with, from the stage and the upgrades. */
export interface BattleSetup {
  stage: number;
  /** Multiplier on enemy hit points. */
  enemyHp: number;
  heroDamage: Record<HeroKind, number>;
  /** Hero levels, for the skills and perks their milestones unlock. */
  heroLevels: Record<HeroKind, number>;
  /** The four potions summons and merges roll from. */
  lineup: readonly HeroKind[];
  wallHp: number;
  startGold: number;
  /** The daily challenge's twists on the rules; absent in every other battle. */
  modifiers?: BattleModifiers;
  /** Endless mode: no last wave, the waves keep coming until the wall falls. */
  endless?: boolean;
  /** A stage on hard mode (stars.ts). */
  hard?: boolean;
  /** The first battle's tutorial: summons free from the first merge to the first upgrade. */
  giftSummons?: number;
  /** Summons free from the start, after losses in a row on an early stage (lossStreak.ts). */
  freeSummons?: number;
  /** The mastery stars of the reactions that have one (reactionPower.ts). */
  mastery?: Partial<Record<ReactionId, number>>;
  /** The lineup's talent picks (talents.ts). */
  talents?: TalentPicks;
  /** What multiplies every reaction's power: rebrew's perk and the week's rule (week.ts); 1 absent. */
  reactionScale?: number;
  /** The reaction the week's rule favours, and what its power is multiplied by on top. */
  focus?: { id: ReactionId; power: number };
  /** The remote config's overrides this battle ran with (remote.ts); absent on the built-in numbers.
   *  A replay plays with them again. */
  remote?: RemoteInEffect;
  /** The stage's goal in place of beating the waves (armyHooks.ts GOAL_STAGES); absent on most. */
  goal?: GoalId;
  /** The runes on the lineup's potions, kind × 4 + tier (runeSave.ts, runeMods.ts); absent with none. */
  runes?: Partial<Record<HeroKind, number[]>>;
}

/** What a daily challenge or a stage's chapter changes inside the battle (the wall, enemy hit
 *  points, start gold and lineup the challenge changes in the setup itself); the wave plan's
 *  part (mix, flyers, winders, elites) only a chapter's stages bring. */
export interface BattleModifiers extends WaveMods {
  /** Multipliers on enemy speed, the summon price, the gold between waves and per kill. */
  enemySpeed: number;
  summonCost: number;
  waveGold: number;
  killGold: number;
  /** Crit chance every shot has before skills. */
  crit: number;
  /** The waves a boss comes in. */
  bossWaves: readonly number[];
  /** Skills never offered. */
  banned: readonly SkillId[];
}

/** Enemy hit points of a stage: stageHpGrowth a stage, stageHpLate.growth a stage past
 *  stageHpLate.from and stageHpEnd.growth past stageHpEnd.from,
 *  times the stage's entry in stageHpScale (1 where it has none), and reactions.hpScale: the
 *  enemies are that much tougher for the reactions the potions set off. */
export function stageHp(stage: number): number {
  const M = BALANCE.meta;
  const late = M.stageHpLate;
  const end = M.stageHpEnd;
  const scale = (M.stageHpScale as Record<string, number | undefined>)[stage] ?? 1;
  const mid = Math.max(0, Math.min(stage, end.from) - late.from);
  return M.stageHpGrowth ** (Math.min(stage, late.from) - 1) * late.growth ** mid * end.growth ** Math.max(0, stage - end.from) * scale * BALANCE.reactions.hpScale;
}

export function heroDamage(level: number): number {
  return 1 + BALANCE.meta.heroDamage * (level - 1);
}

export function battleSetup(m: MetaSave, stage = m.stage): BattleSetup {
  const heroes = {} as Record<HeroKind, number>;
  // the lab adds its share to every potion alike
  const lab = 1 + workshopValue('lab', m.workshop.lab);
  for (const k of Object.keys(m.heroes) as HeroKind[]) heroes[k] = heroDamage(m.heroes[k]) * lab;
  const modifiers = stageModifiers(stage);
  const mastery = masteryOf(m);
  const talents = battleTalents(m.alchemy.talents, m.lineup, m.heroes);
  const reactionScale = 1 + perkOf(m, 'reaction');
  const remote = activeRemote();
  const runes = battleRunes(m.runes, m.lineup);
  return {
    stage,
    enemyHp: stageHp(stage),
    heroDamage: heroes,
    heroLevels: { ...m.heroes },
    lineup: [...m.lineup],
    wallHp: BALANCE.wallHp * (1 + workshopValue('wall', m.workshop.wall) + perkOf(m, 'wall')),
    startGold: BALANCE.startGold + workshopValue('startGold', m.workshop.startGold) + perkOf(m, 'gold'),
    ...(modifiers && { modifiers }),
    ...(mastery && { mastery }),
    ...(talents && { talents }),
    ...(reactionScale > 1 && { reactionScale }),
    ...(remote && { remote }),
    ...(GOAL_STAGES[stage] && { goal: GOAL_STAGES[stage] }),
    ...(runes && { runes }),
  };
}

let base: BattleSetup | undefined;

/** The setup of a battle without any progress: stage 1, nothing upgraded. Built on first use and
 *  kept, the same object every time: built as this module loads, it would run while an import
 *  cycle through the save (metaSchema.ts) is half done. meta.ts builds it as it loads, which is
 *  when it was always built for the callers outside the sim. */
export function baseSetup(): BattleSetup {
  return (base ??= battleSetup(newMeta(), 1));
}
