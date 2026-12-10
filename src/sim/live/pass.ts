// The season pass's free track (§3.2-3.5): XP from how far the save's own counters moved since the
// season's snapshot (so a clock set forward earns nothing), levels, claims kept as a bitmap per
// season, and the season's end, which hands out what was reached and not claimed. The game layer
// reads the counters from the save (liveCounters in the game layer) and applies the rewards.

import PASS from './pass.json';

export type Counters = Record<string, number>;

export interface PassReward {
  crystals?: number;
  shards?: number;
  /** A chest id for queueChest. */
  chest?: string;
  /** The season's badge, kept in PassSave.badges. */
  badge?: boolean;
}

export interface PassQuest {
  id: string;
  counter: string;
  goal: number;
  /** The counter's value counts, not its gain since the snapshot (a weekly best). */
  reach?: boolean;
  /** Played instead when the snapshot's `cleared` is `from` or more (no stage left to clear). */
  alt?: { counter: string; goal: number; from: number };
}

export interface PassSave {
  /** Only moves forward. */
  season: number;
  /** The counters when the season (or the pass) started. */
  snap: Counters;
  /** Levels claimed, bit lv - 1. */
  got: number;
  /** The season's quests done, bit = slot in questsOf(season). */
  quests: number;
  /** The season id of a bought paid track (S21); nothing writes it in v1. */
  paid?: string;
  /** Seasons whose badge was earned. */
  badges: number[];
}

export const LEVELS: number = PASS.levels;
export const XP_PER_LEVEL: number = PASS.xpPerLevel;
export const UNLOCK_CLEARED: number = PASS.unlockCleared;
export const QUESTS: readonly PassQuest[] = PASS.quests;
export const FREE: readonly PassReward[] = PASS.free;
/** The paid track is drawn only when this is true (S21). */
export const PAID_TRACK = false;

const bit = (i: number) => 1 << i;
const has = (bits: number, i: number) => (bits & bit(i)) !== 0;

/** The season's quests: QUESTS shuffled by a generator seeded with the season, the first
 *  questsPerSeason of them, so every player of a season gets the same ones. */
export function questsOf(season: number): PassQuest[] {
  const out = [...QUESTS];
  let s = (Math.imul(season + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.slice(0, PASS.questsPerSeason);
}

const gain = (c: Counters, snap: Counters, key: string) => Math.max(0, (c[key] ?? 0) - (snap[key] ?? c[key] ?? 0));

/** A quest's progress toward its goal (the alt quest where the snapshot says so). */
export function questProgress(q: PassQuest, c: Counters, snap: Counters): { now: number; goal: number } {
  const use = q.alt && (snap.cleared ?? 0) >= q.alt.from ? { ...q.alt, reach: false } : q;
  const now = use.reach ? (c[use.counter] ?? 0) : gain(c, snap, use.counter);
  return { now: Math.min(now, use.goal), goal: use.goal };
}

/** The pass's quests bitmap with every quest now done added (a quest once done stays done, even
 *  when a weekly best resets). */
export function doneQuests(p: PassSave, c: Counters): number {
  let bits = p.quests;
  questsOf(p.season).forEach((q, i) => {
    const pr = questProgress(q, c, p.snap);
    if (pr.now >= pr.goal) bits |= bit(i);
  });
  return bits;
}

/** XP this season: each weighted counter's gain, and questXp per quest done. */
export function passXp(p: PassSave, c: Counters, quests = doneQuests(p, c)): number {
  let xp = 0;
  for (const [key, w] of Object.entries(PASS.xp)) xp += gain(c, p.snap, key) * w;
  for (let i = 0; i < PASS.questsPerSeason; i++) if (has(quests, i)) xp += PASS.questXp;
  return xp;
}

/** The level reached: 1 on unlocking (the welcome reward), one more per XP_PER_LEVEL, up to LEVELS. */
export const levelOf = (xp: number): number => Math.min(LEVELS, 1 + Math.floor(Math.max(0, xp) / XP_PER_LEVEL));

/** Levels reached and not claimed, lowest first. */
export function claimable(p: PassSave, level: number): number[] {
  const out: number[] = [];
  for (let lv = 1; lv <= Math.min(level, LEVELS); lv++) if (!has(p.got, lv - 1)) out.push(lv);
  return out;
}

/** A new pass for `season`, counting from `c`: on unlocking it, and on each new season. */
export function newPass(season: number, c: Counters, badges: number[] = [], paid?: string): PassSave {
  return { season, snap: { ...c }, got: 0, quests: 0, badges, ...(paid === undefined ? {} : { paid }) };
}

/** Claims `lv` when it is reached and not claimed yet: the pass after it and its reward, or null. */
export function claimLevel(p: PassSave, lv: number, level: number): { pass: PassSave; reward: PassReward } | null {
  if (!Number.isInteger(lv) || lv < 1 || lv > Math.min(level, LEVELS) || has(p.got, lv - 1)) return null;
  const reward = FREE[lv - 1];
  const badges = reward.badge && !p.badges.includes(p.season) ? [...p.badges, p.season] : p.badges;
  return { pass: { ...p, got: p.got | bit(lv - 1), badges }, reward };
}

/** Every level reached and not claimed, claimed at once (the season's end, §3.5). */
export function claimAll(p: PassSave, level: number): { pass: PassSave; rewards: { lv: number; reward: PassReward }[] } {
  let pass = p;
  const rewards: { lv: number; reward: PassReward }[] = [];
  for (const lv of claimable(p, level)) {
    const got = claimLevel(pass, lv, level)!;
    pass = got.pass;
    rewards.push({ lv, reward: got.reward });
  }
  return { pass, rewards };
}

/** The pass at `season` (seasonOf the effective time, never lower than the pass's own): the same
 *  pass while the season holds; past it, the old season's reached levels handed out, then a new
 *  pass counting from `c`. Handing out is once only: the old season's record goes with it and the
 *  season never goes back. */
export function rollSeason(p: PassSave, season: number, c: Counters): { pass: PassSave; rewards: { lv: number; reward: PassReward }[] } {
  if (season <= p.season) return { pass: p, rewards: [] };
  const quests = doneQuests(p, c);
  const { pass: old, rewards } = claimAll({ ...p, quests }, levelOf(passXp(p, c, quests)));
  return { pass: newPass(season, c, old.badges, p.paid), rewards };
}

/** Whether the paid track of `season` was bought (S21; always false in v1). */
export const paidOwned = (p: PassSave | undefined, season: number): boolean => PAID_TRACK && p?.paid === `s${season}`;
