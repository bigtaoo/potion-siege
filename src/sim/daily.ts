// The daily hooks: a seven-day login reward and three tasks a day, both paid in crystals.
// Days are local calendar dates ('2026-10-15'), passed in so the rules stay testable. A missed
// day does not reset the login streak; the next claim simply gives the next day's reward.
// Days only move forward: a device clock turned back reads as the latest day the save has seen
// (gameDay), and every "new day" test is `today > stored`, so nothing is paid twice.

import { dateOf } from './calendar';
import { endlessOpen } from './endless';
import type { MetaSave } from './metaSchema';
import { int } from './parse';
import { hash, Rng } from './rng';
import { BALANCE, REACTION_IDS } from './types';
import { rollWeek } from './week';
import { queueChest } from './cardSave';
import { earnCrystals } from './economy';

const D = BALANCE.daily;

export type TaskId = keyof typeof D.tasks;
export const TASK_IDS = Object.keys(D.tasks) as TaskId[];

export interface DailyTask {
  id: TaskId;
  progress: number;
  claimed: boolean;
}

export interface DailySave {
  /** The day the tasks were rolled for. */
  day: string;
  tasks: DailyTask[];
  /** Login rewards claimed so far, all time; the next one is day `claims % 7 + 1`. */
  claims: number;
  /** The day of the last login claim. */
  lastClaim: string;
  /** Today's bonus for claiming all three tasks was paid. */
  bonus: boolean;
  /** Result screen ×2 ads paid out today. */
  doubles: number;
  /** Tasks claimed and days all three were, ever (S20: the pass's dailyDone, dailyAllDone). */
  done: number;
  allDone: number;
}

/** The local calendar date of `now`. */
export function dayOf(now: Date): string {
  return dateOf(now);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The day the game runs on: the device's date, or the latest day this save has seen when the
 *  clock was turned back (rollDay keeps `daily.day` at that latest day). */
export function gameDay(m: MetaSave, now: Date): string {
  const seen = [m.daily.day, m.daily.lastClaim, m.shop.chestDay, m.shop.adDay, m.challenge.date, m.welcome.day, m.sweep.day];
  return seen.reduce((latest, d) => (DAY.test(d) && d > latest ? d : latest), dayOf(now));
}

export function newDaily(): DailySave {
  return { day: '', tasks: [], claims: 0, lastClaim: '', bonus: false, doubles: 0, done: 0, allDone: 0 };
}

/** Reads the stored daily part, dropping anything that does not fit. */
export function parseDaily(v: unknown): DailySave {
  const out = newDaily();
  if (!v || typeof v !== 'object') return out;
  const d = v as Record<string, unknown>;
  if (typeof d.day === 'string') out.day = d.day;
  if (typeof d.lastClaim === 'string') out.lastClaim = d.lastClaim;
  out.claims = int(d.claims, 0, Number.MAX_SAFE_INTEGER, 0);
  out.bonus = d.bonus === true;
  out.doubles = int(d.doubles, 0, Number.MAX_SAFE_INTEGER, 0);
  out.done = int(d.done, 0, Number.MAX_SAFE_INTEGER, 0);
  out.allDone = int(d.allDone, 0, Number.MAX_SAFE_INTEGER, 0);
  if (Array.isArray(d.tasks)) {
    for (const t of d.tasks as Record<string, unknown>[]) {
      if (!t || !TASK_IDS.includes(t.id as TaskId)) continue;
      out.tasks.push({ id: t.id as TaskId, progress: int(t.progress, 0, taskGoal(t.id as TaskId), 0), claimed: t.claimed === true });
    }
  }
  return out;
}

/** On a new day, rolls that day's tasks (the same for everyone on that date who has the same
 *  modes open: the endless task only comes once endless mode is open). */
export function rollDay(m: MetaSave, today: string): void {
  rollWeek(m, today);
  if (!(today > m.daily.day)) return;
  m.daily.day = today;
  m.daily.bonus = false;
  m.daily.doubles = 0;
  const pool = TASK_IDS.filter((id) => (id !== 'endless' || endlessOpen(m)) && (id !== 'react' || reacted(m)));
  m.daily.tasks = new Rng(hash(today)).sample(pool, D.taskCount).map((id) => ({ id, progress: 0, claimed: false }));
}

/** Some reaction has gone off: before that a reaction task would ask for what the player cannot know. */
function reacted(m: MetaSave): boolean {
  return REACTION_IDS.some((id) => m.achievements.stats.reactions[id] > 0);
}

export function taskGoal(id: TaskId): number {
  return D.tasks[id].n;
}

export function taskReward(id: TaskId): number {
  return D.tasks[id].reward;
}

export function addProgress(m: MetaSave, id: TaskId, n = 1): void {
  for (const t of m.daily.tasks) if (t.id === id) t.progress = Math.min(taskGoal(id), t.progress + n);
}

export function taskDone(t: DailyTask): boolean {
  return t.progress >= taskGoal(t.id);
}

export function claimTask(m: MetaSave, index: number): number {
  const t = m.daily.tasks[index];
  if (!t || t.claimed || !taskDone(t)) return 0;
  t.claimed = true;
  m.daily.done++;
  earnCrystals(m, taskReward(t.id));
  return taskReward(t.id);
}

/** 0-based day of the seven-day login track the next claim pays. */
export function loginDay(m: MetaSave): number {
  return m.daily.claims % D.login.length;
}

export function loginReward(day: number): number {
  return D.login[day];
}

export function canClaimLogin(m: MetaSave, today: string): boolean {
  return today > m.daily.lastClaim;
}

export function claimLogin(m: MetaSave, today: string): number {
  if (!canClaimLogin(m, today)) return 0;
  const reward = loginReward(loginDay(m));
  earnCrystals(m, reward);
  m.daily.claims++;
  m.daily.lastClaim = today;
  return reward;
}

/** Crystals for claiming all of today's tasks. */
export const ALL_DONE_BONUS = D.allDone;

/** Every task of today is claimed and the bonus for it is not yet. */
export function bonusReady(m: MetaSave): boolean {
  return !m.daily.bonus && m.daily.tasks.length > 0 && m.daily.tasks.every((t) => t.claimed);
}

export function claimBonus(m: MetaSave): number {
  if (!bonusReady(m)) return 0;
  m.daily.bonus = true;
  m.daily.allDone++;
  earnCrystals(m, D.allDone);
  queueChest(m, 'wood');
  return D.allDone;
}

/** Something on the tasks panel waits to be claimed. */
export function tasksClaimable(m: MetaSave): boolean {
  return m.daily.tasks.some((t) => !t.claimed && taskDone(t)) || bonusReady(m);
}
