// The shape of balance.json, written out: types.ts checks the table against it, so a key that is
// misspelt, missing, extra or of the wrong kind fails type-checking instead of reading as
// undefined in a battle. The ids the table names as strings (the lineup, the welcome potion, the
// chapters' twists) are checked as it loads (types.ts), the JSON import knowing them only as
// strings. Overrides for tuning runs (BAL='{...}' in scripts/) are typed as BalanceOverride.

import type { ArmyKind, EnemyKind, HeroKind } from './types';

/** Every potion: its damage and seconds between shots, and the stage that unlocks it (absent:
 *  open from the start or by the shop alone). */
interface Potion {
  damage: number;
  interval: number;
  unlockStage?: number;
}

/** A new potion as the battles read it once its chunk filled it in (sim/kinds2/kinds2.json). */
export type Potion2 = Potion & Record<string, number>;

export interface HeroTable {
  arcane: Potion;
  fire: Potion & { splash: number };
  ice: Potion & { slow: number; slowTime: number };
  lightning: Potion & { chains: number; chainRange: number; chainFalloff: number };
  poison: Potion & { poisonDps: number; poisonTime: number; rustStep: number; rustMax: number; rustTime: number };
  wind: Potion & {
    push: number;
    pushStar: number[];
    pushTime: number;
    weight: Record<Exclude<EnemyKind, ArmyKind>, number>;
    bossSlow: number;
    bossSlowTime: number;
  };
  light: Potion & { pierce: number; beamWidth: number; beamReach: number };
  metal: Potion;
  vine: Potion & { rootTime: number; bossSlow: number; tangleTime: number };
  /** The new potions: only their unlock here, the rest in their chunk (sim/kinds2). */
  tide: { unlockStage: number };
  stone: { unlockStage: number };
  umbra: { unlockStage: number };
  /** Batch 2's, opened by reaching a floor of the tower (endless) for the first time. */
  amber: { unlockFloor: number };
  comet: { unlockFloor: number };
  charm: { unlockFloor: number };
}

export interface EnemyStats {
  hp: number;
  speed: number;
  radius: number;
  wallDps: number;
  gold: number;
}

/** Shares of the walking crowd that are runners and brutes (the rest grunts). */
export interface Mix {
  runner: number;
  brute: number;
}

/** What a chapter's theme or a stage twist changes (chapters.ts): enemy speed times, the walking
 *  mix, flyers, winders and elites on top, the boss waves. */
export interface StageMods {
  speed?: number;
  mix?: Mix;
  flyers?: number;
  winders?: number;
  elite?: number;
  bossWaves?: number[];
}

export type TwistId = 'runners' | 'armoured' | 'swift' | 'skies' | 'winders' | 'elite' | 'finale';

export interface ChapterRow {
  id: string;
  bg: string;
  theme: StageMods;
  /** The twists by stage within the chapter, 1-10. */
  twists: { [stage: string]: TwistId[] | undefined };
}

/** The stage and wave a kind first turns up on as a debut (debuts.ts). */
export interface Debut {
  stage: number;
  wave: number;
}

/** A task's goal and the crystals it pays. */
export interface Goal {
  n: number;
  reward: number;
}

interface Workshop {
  max: number;
  step: number;
  base: number;
  growth: number;
}

export type WeekRuleId = 'surge' | 'focus' | 'glass' | 'brittle';
export type WeekTaskId = 'kinds' | 'react' | 'tower' | 'challenge';
export type DailyTaskId = 'play' | 'win' | 'kill' | 'summon' | 'merge' | 'ultimate' | 'skill' | 'boss' | 'challenge' | 'endless' | 'react';

/** A rule of the week (week.ts): reactions' power times, and enemy hit points, potion damage and
 *  the wall times (absent: unchanged). */
export interface WeekRule {
  power: number;
  hp?: number;
  damage?: number;
  wall?: number;
}

export interface BalanceSchema {
  startGold: number;
  summonCostBase: number;
  summonCostStep: number;
  summonCostSquare: number;
  wallHp: number;
  field: { top: number; left: number; right: number; parapet: number };
  grid: { cols: number; rows: number; x0: number; y0: number; cellW: number; cellH: number };
  commander: {
    summonsPerCell: number; extraCells: number; charge: number; bossCharge: number; autoCast: number; flight: number;
    bomb: { radius: number; seconds: number; min: number; push: number };
    frost: { radius: number; time: number; bossSlow: number };
    acid: { radius: number; time: number; share: number; slow: number };
    x: number; y: number;
  };
  maxStar: number;
  lineup: HeroKind[];
  starDamage: number[];
  starSpeed: number[];
  projectileSpeed: number;
  critMultiplier: number;
  targeting: { wallNear: number };
  heroes: HeroTable;
  /** The new army's (ARMY_KINDS) come with its lazy chunk (sim/army/army.json), added on load. */
  enemies: Record<Exclude<EnemyKind, ArmyKind>, EnemyStats>;
  bosses: {
    chapter: number;
    clock: { every: number; first: number; mice: number; hp: number; gold: number; spread: number };
    tripod: { shield: number; ice: number; other: number; regrow: number };
    anvil: { every: number; leap: number; leapTime: number; slamFirst: number; slamEvery: number; slam: number; stun: number; reach: number };
    gear: { at: number; guard: number; speed: number };
  };
  flyer: { stage: number; wave: number; share: number; shareStep: number; maxShare: number; weave: number; weaveRate: number; splash: number };
  winder: { stage: number; wave: number; at: number[]; bossAt: number[]; twoFrom: number; gap: number; every: number; range: number; heal: number };
  debuts: { flyer: Debut & { rush: number }; winder: Debut; elite: Debut & { every: number } };
  waves: {
    count: number; ramp: number[]; rampCurve: number; spawnWindow: number; gap: number; callAt: number; baseCount: number;
    earlyCrowd: number[]; firstCrowd: number; firstHp: number;
    horde: { rushes: number[]; cols: number; rowGap: number; size: number; charge: number; hp: number };
    earlyHp: number[]; earlyHpGold: number; earlyHpTo: number; countStep: number; baseHp: number; hpGrowth: number;
    waveBonusGold: number; mix: Mix; bossWaves: number[];
  };
  chapters: ChapterRow[];
  twists: Record<TwistId, StageMods>;
  elite: { hp: number; gold: number; radius: number };
  upgrade: { costs: number[]; costStep: number };
  reactions: {
    cooldown: number; hpScale: number; frostTime: number; shockTime: number;
    steam: { damage: number; radius: number; slow: number; slowTime: number };
    superconduct: { damage: number; radius: number };
    overload: { damage: number; radius: number };
    electrolysis: { radius: number; rust: number };
    combustion: { damage: number; radius: number };
    firestorm: { burn: number; radius: number };
    blizzard: { slow: number; slowTime: number; radius: number };
    resonance: { damage: number };
    glareTime: number; magnetTime: number;
    prism: { damage: number; bolts: number; range: number };
    flare: { damage: number; radius: number; slow: number; slowTime: number };
    magnetize: { damage: number; radius: number; pull: number };
    molten: { burn: number; time: number };
    spores: { radius: number };
    bramble: { damage: number; radius: number; root: number };
    masteryStep: number; legendPower: number; legendReach: number; findReward: number;
  };
  skills: SkillNumbers;
  meta: {
    stageHpGrowth: number;
    stageHpLate: { from: number; growth: number };
    stageHpEnd: { from: number; growth: number };
    /** Enemy hit points times, by stage (absent: 1). */
    stageHpScale: { [stage: string]: number | undefined };
    stageCount: number; chapterChest: number;
    reward: { perWave: number; perKills: number; winBonus: number; firstClear: number; stageStep: number };
    heroMax: number; heroDamage: number;
    heroCost: { base: number; growth: number };
    pace: { battles: number; perBattle: number };
    workshop: { wall: Workshop; startGold: Workshop; crystals: Workshop; lab: Workshop & { from: number } };
  };
  alchemy: {
    rack: { from: number; base: number; perStage: number; capHours: number };
    replay: { free: number; factor: number };
    stuck: { assistAfter: number; exitsAfter: number };
    rebrew: {
      from: number; perStage: number; perStar: number; keepLab: number;
      perks: Record<'reaction' | 'wall' | 'gold' | 'crystals', { max: number; step: number; cost: number }>;
    };
    week: { rules: Record<WeekRuleId, WeekRule>; tasks: Record<WeekTaskId, Goal> };
  };
  daily: { login: number[]; taskCount: number; allDone: number; tasks: Record<DailyTaskId, Goal> };
  welcome: { gifts: number[]; potion: HeroKind };
  reminders: { dailyHour: number; gapHours: number; quietFrom: number; quietTo: number; askAfterRuns: number };
  challenge: {
    minStage: number; stageAhead: number; modifiers: number; attempts: number; adAttempts: number;
    tiers: { wave: number; reward: number }[];
    streakStep: number; streakCap: number;
    mods: {
      swift: { speed: number; hp: number };
      ironWall: { wall: number };
      cheap: { summon: number; waveGold: number };
      twinBoss: { waves: number[] };
      critDay: { crit: number; hp: number };
      trial: Record<string, never>;
      solo: { kinds: number };
      goldRain: { killGold: number; startGold: number };
    };
  };
  endless: {
    unlock: number; stage: number; hpGrowth: number; maxCount: number; bruteStep: number; bruteMax: number;
    flyerStep: number; flyerMax: number; winderEvery: number; winderMax: number; bossEvery: number; chapterEvery: number;
    catalyst: { every: number; max: number; volatile: number; wide: number; potent: number; quick: number; bulwark: number; bounty: number };
    hpScale: number; perWave: number; runCap: number;
    milestones: { wave: number; reward: number }[];
    achievement: { goal: number; reward: number }[];
  };
  shop: {
    chest: number; ad: number; adsPerDay: number; doublesPerDay: number;
    sweeps: number; sweepAds: number; sweepShare: number; unlock: Partial<Record<HeroKind, number>>;
  };
  /** The potion cards a level costs besides crystals, and the chests that drop them (cards.ts, chests.ts). */
  cards: {
    /** Cards a common potion's level costs, by band of five levels; the last band runs to the top. */
    bands: number[];
    /** Per rarity: the bands divided by `div` (rounded up), shards one overflow card turns into and shards that buy one card. */
    tiers: Record<'common' | 'rare' | 'epic' | 'legendary', { div: number; shard: number; price: number }>;
    /** A potion's pile holds a chest's cards up to what this many next levels cost; the rest turns to shards. */
    capLevels: number;
    /** A won battle's pouch holds one card more every this many stages. */
    pouchStep: number;
    /** Cards each of the starting four gets from stage 1's first clear. */
    starter: number;
    /** Cards per chest and odds per rarity, common to legendary, in percent. */
    chests: Record<'pouch' | 'wood' | 'silver' | 'gold' | 'chapter', { cards: number; odds: number[] }>;
    /** Chests (wood and up) until the last card of one is sure to be epic, or legendary. */
    pity: { epic: number; legendary: number };
  };
}

/** The skills' numbers (skills.ts, battleSkills.ts). */
interface SkillNumbers {
  allDamage: number; allSpeed: number; crit: number; gold: number; wallRepair: number;
  wallMax: number; classDamage: number; fireRadius: number; iceFreezeChance: number;
  iceFreezeTime: number; lightningChains: number; fireBurn: number; fireBurnPlus: number;
  burnTime: number; fireChain: number; fireChainRadius: number; burstBolt: number;
  burstBoltRadius: number; arcaneMark: number; arcaneMarkPlus: number; markTime: number;
  multiBolt: number; splitBolt: number; splitBolts: number; splitRange: number;
  frostBoltSlow: number; frostBoltTime: number; frostBoltBrittle: number; frostbiteStacks: number;
  frostbiteFreeze: number; frostbiteTime: number; iceFreezePlus: number; shatter: number;
  shatterChill: number; brittle: number; shatterRadius: number; bossFreezeSlow: number;
  bossShatter: number; superconduct: number; lightningStatic: number; lightningStaticPlus: number;
  staticTime: number; thunderEvery: number; thunderstrike: number; thunderRadius: number;
  plasmaBurn: number; rustExtra: number; rustPlus: number; electrolysisRust: number;
  acidRadius: number; meltRadius: number; windPush: number; windHaste: number;
  windPushPlus: number; gustEvery: number; gust: number; gustDepth: number; vortexTime: number;
  vortexRadius: number; vortexPull: number; windFire: number; windFireRadius: number;
  lightWide: number; lightGlareSlow: number; lightGlareTime: number; lightGlarePlus: number;
  metalShrapnel: number; metalShrapnelRadius: number; metalCrush: number; metalCrushTime: number;
  metalCrushPlus: number; metalBreakTime: number; metalFire: number; vineRoot: number;
  vineThorns: number; vineThornsPlus: number; vineSpreadRange: number;
}

/** `T` as the JSON import types it: every string-valued id widened to string. */
export type AsJson<T> = T extends string ? string : T extends (infer E)[] ? AsJson<E>[] : T extends object ? { [K in keyof T]: AsJson<T[K]> } : T;

/** `T` with every key `Shape` has no room for, at any depth, turned to never, so a value of `T`
 *  only satisfies it with no extra keys (satisfies alone does not look for them in a value that
 *  is not an object literal, such as a JSON import). */
export type NoExtraKeys<T, Shape> = T extends (infer E)[]
  ? NonNullable<Shape> extends (infer S)[]
    ? NoExtraKeys<E, S>[]
    : T
  : T extends object
    ? { [K in keyof T]: K extends keyof NonNullable<Shape> ? NoExtraKeys<T[K], NonNullable<Shape>[K]> : never }
    : T;

/** A tuning run's changes to the table: any part of it, at any depth (arrays whole). */
export type BalanceOverride = DeepPartial<BalanceSchema>;
type DeepPartial<T> = T extends unknown[] ? T : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;
