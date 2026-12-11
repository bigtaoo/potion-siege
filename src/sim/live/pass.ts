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
  /** The season's badge frame (the paid track's last level, S21), kept in PassSave.frames. */
  frame?: boolean;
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
  /** The season id of a bought paid track (S21): 's' + season. */
  paid?: string;
  /** Paid levels claimed, bit lv - 1 (S21). */
  pgot?: number;
  /** Seasons whose badge was earned. */
  badges: number[];
  /** Seasons whose badge frame was earned (S21). */
  frames?: number[];
}

export const LEVELS: number = PASS.levels;
export const XP_PER_LEVEL: number = PASS.xpPerLevel;
export const UNLOCK_CLEARED: number = PASS.unlockCleared;
export const QUESTS: readonly PassQuest[] = PASS.quests;
export const FREE: readonly PassReward[] = PASS.free;
/** The paid track is drawn only when this is true (S21). */
export const PAID_TRACK = true;
/** The paid track (S21): crystals every level, shards every few, the badge frame on the last. */
export const PAID: readonly PassReward[] = Array.from({ length: LEVELS }, (_, i) => {
  const lv = i + 1;
  const r: PassReward = { crystals: PASS.paid.crystals };
  if (lv % PASS.paid.shardsEvery === 0) r.shards = PASS.paid.shards;
  if (lv === PASS.paid.frameAt) r.frame = true;
  return r;
});
/** The whole paid track in crystals and shards: what a bought pass with no season to go on
 *  pays at once (S21). */
export const PAID_TOTAL = {
  crystals: PAID.reduce((n, r) => n + (r.crystals ?? 0), 0),
  shards: PAID.reduce((n, r) => n + (r.shards ?? 0), 0),
};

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

/** Whether `p`'s own season has its paid track bought. */
const paidOn = (p: PassSave): boolean => PAID_TRACK && p.paid === `s${p.season}`;

/** Whether level `lv` has something to claim: its free reward, or the paid one once bought. */
const open = (p: PassSave, lv: number): boolean => !has(p.got, lv - 1) || (paidOn(p) && !has(p.pgot ?? 0, lv - 1));

/** Levels reached with something not claimed, lowest first. */
export function claimable(p: PassSave, level: number): number[] {
  const out: number[] = [];
  for (let lv = 1; lv <= Math.min(level, LEVELS); lv++) if (open(p, lv)) out.push(lv);
  return out;
}

/** Two rewards as one. */
function joined(a: PassReward | null, b: PassReward | null): PassReward {
  const r: PassReward = { ...(a ?? {}) };
  if (b?.crystals) r.crystals = (r.crystals ?? 0) + b.crystals;
  if (b?.shards) r.shards = (r.shards ?? 0) + b.shards;
  if (b?.frame) r.frame = true;
  return r;
}

/** A new pass for `season`, counting from `c`: on unlocking it, and on each new season. */
export function newPass(season: number, c: Counters, badges: number[] = [], paid?: string): PassSave {
  return { season, snap: { ...c }, got: 0, quests: 0, badges, ...(paid === undefined ? {} : { paid }) };
}

/** Claims `lv` when it is reached and not claimed yet: the pass after it and its reward, or null. */
export function claimLevel(p: PassSave, lv: number, level: number): { pass: PassSave; reward: PassReward } | null {
  if (!Number.isInteger(lv) || lv < 1 || lv > Math.min(level, LEVELS) || !open(p, lv)) return null;
  const free = has(p.got, lv - 1) ? null : FREE[lv - 1];
  const paid = paidOn(p) && !has(p.pgot ?? 0, lv - 1) ? PAID[lv - 1] : null;
  const reward = joined(free, paid);
  const badges = reward.badge && !p.badges.includes(p.season) ? [...p.badges, p.season] : p.badges;
  const next: PassSave = { ...p, got: p.got | bit(lv - 1), badges };
  if (paid) next.pgot = (p.pgot ?? 0) | bit(lv - 1);
  if (paid?.frame && !(p.frames ?? []).includes(p.season)) next.frames = [...(p.frames ?? []), p.season];
  return { pass: next, reward };
}

/** The paid track of `p`'s season bought (S21): the pass with it and the paid rewards of the
 *  levels already reached, handed out at once; null when it already has it. */
export function buyPaid(p: PassSave, level = 0): { pass: PassSave; reward: PassReward } | null {
  if (paidOn(p)) return null;
  let pass: PassSave = { ...p, paid: `s${p.season}`, pgot: 0 };
  let reward: PassReward = {};
  for (let lv = 1; lv <= Math.min(level, LEVELS); lv++) {
    reward = joined(reward, PAID[lv - 1]);
    pass = { ...pass, pgot: (pass.pgot ?? 0) | bit(lv - 1) };
    if (PAID[lv - 1].frame && !(pass.frames ?? []).includes(p.season)) pass.frames = [...(pass.frames ?? []), p.season];
  }
  return { pass, reward };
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
  const next = newPass(season, c, old.badges);
  return { pass: old.frames ? { ...next, frames: old.frames } : next, rewards };
}

/** Whether the paid track of `season` was bought (S21). */
export const paidOwned = (p: PassSave | undefined, season: number): boolean => PAID_TRACK && p?.paid === `s${season}`;
