// The week (plan 5c and 6): every week the tower climbs under one rule that bends the reactions,
// the same for everyone (its own board ranks the week's furthest floor), and four weekly tasks
// pay crystals. A week is named by its Monday ('2026-11-02'); days come in as gameDay does
// them, so a clock turned back never opens a week twice.

import { civilDate, civilDays } from './calendar';
import type { BattleSetup } from './battleSetup';
import type { MetaSave } from './metaSchema';
import { hash, Rng } from './rng';
import { BALANCE, REACTION_IDS, type ReactionId } from './types';
import { earnCrystals } from './economy';

const W = BALANCE.alchemy.week;

export type WeekRuleId = keyof typeof W.rules;
export const WEEK_RULES = Object.keys(W.rules) as WeekRuleId[];
export type WeekTaskId = keyof typeof W.tasks;
export const WEEK_TASKS = Object.keys(W.tasks) as WeekTaskId[];

export interface WeekSave {
  /** The Monday of the week the rest is for; '' before the first. */
  id: string;
  /** The furthest tower floor this week. */
  best: number;
  /** Reactions set off this week, and the kinds among them. */
  reactions: number;
  kinds: ReactionId[];
  /** Daily challenges played this week. */
  challenges: number;
  claimed: WeekTaskId[];
  /** Weekly tasks claimed, ever (S20: the pass's weekDone); kept across weeks. */
  done: number;
}

export interface WeekRule {
  id: WeekRuleId;
  /** The reaction `focus` favours (every rule names one, for the panel's picture). */
  reaction: ReactionId;
}

export function newWeek(): WeekSave {
  return { id: '', best: 0, reactions: 0, kinds: [], challenges: 0, claimed: [], done: 0 };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const n = (v: unknown) => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0);

export function parseWeek(raw: unknown): WeekSave {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = newWeek();
  if (typeof d.id === 'string' && DAY.test(d.id)) out.id = d.id;
  out.best = Math.min(999, n(d.best));
  out.reactions = n(d.reactions);
  out.challenges = Math.min(7, n(d.challenges));
  out.done = n(d.done);
  if (Array.isArray(d.kinds)) out.kinds = REACTION_IDS.filter((id) => (d.kinds as unknown[]).includes(id));
  if (Array.isArray(d.claimed)) out.claimed = WEEK_TASKS.filter((id) => (d.claimed as unknown[]).includes(id));
  return out;
}

/** 0 on Monday to 6 on Sunday (1970-01-01 was a Thursday). */
function weekday(days: number): number {
  return (((days + 3) % 7) + 7) % 7;
}

const daysOf = (day: string): number => {
  const [y, m, d] = day.split('-').map(Number);
  return civilDays(y!, m!, d!);
};

/** The Monday of the week `day` falls in. */
export function weekOf(day: string): string {
  const at = daysOf(day);
  return civilDate(at - weekday(at));
}

/** Days from `day` to the next Monday, 1 to 7. */
export function daysLeft(day: string): number {
  return 7 - weekday(daysOf(day));
}

/** The reactions a week's rule may name: those of the six first potions, which every tower
 *  climber has. The later potions' come after them in REACTION_IDS and stay out, so adding them
 *  changed no week's rule. */
const WEEK_REACTIONS = REACTION_IDS.slice(0, 8);

/** The week's rule: the same for every player in that week. */
export function weekRule(week: string): WeekRule {
  const rng = new Rng(hash(`week:${week}`));
  return { id: rng.pick(WEEK_RULES), reaction: rng.pick(WEEK_REACTIONS) };
}

/** The furthest floor of `day`'s week: the save's best while its week is that one, else none
 *  yet (the save rolls on with the next day roll or climb). */
export function weekBest(m: MetaSave, day: string): number {
  return m.alchemy.week.id === weekOf(day) ? m.alchemy.week.best : 0;
}

/** Starts the save on the week of `day` when it is a later one. */
export function rollWeek(m: MetaSave, day: string): void {
  const id = weekOf(day);
  if (!(id > m.alchemy.week.id)) return;
  m.alchemy.week = { ...newWeek(), id, done: m.alchemy.week.done };
}

/** The tower's setup under the week's rule. */
export function weekSetup(s: BattleSetup, rule: WeekRule): BattleSetup {
  const r = W.rules[rule.id];
  const out: BattleSetup = { ...s, enemyHp: s.enemyHp * (r.hp ?? 1), wallHp: s.wallHp * (r.wall ?? 1) };
  if (rule.id === 'focus') out.focus = { id: rule.reaction, power: r.power };
  else out.reactionScale = (s.reactionScale ?? 1) * r.power;
  if (r.damage) {
    out.heroDamage = { ...s.heroDamage };
    for (const k of Object.keys(out.heroDamage) as (keyof typeof out.heroDamage)[]) out.heroDamage[k] *= r.damage;
  }
  return out;
}

/** A tower run that reached `wave` this week: true on a new best of the week. */
export function bookWeekFloor(m: MetaSave, wave: number, week = m.alchemy.week.id): boolean {
  const w = m.alchemy.week;
  // a climb begun under last week's rule ending in this week counts for neither
  if (week !== w.id || wave <= w.best) return false;
  w.best = wave;
  return true;
}

/** Reactions set off in a live battle. */
export function countWeekReaction(m: MetaSave, id: ReactionId): void {
  const w = m.alchemy.week;
  w.reactions++;
  if (!w.kinds.includes(id)) w.kinds.push(id);
}

export function weekGoal(id: WeekTaskId): number {
  return W.tasks[id].n;
}

export function weekReward(id: WeekTaskId): number {
  return W.tasks[id].reward;
}

export function weekProgress(m: MetaSave, id: WeekTaskId): number {
  const w = m.alchemy.week;
  const v = id === 'kinds' ? w.kinds.length : id === 'react' ? w.reactions : id === 'tower' ? w.best : w.challenges;
  return Math.min(weekGoal(id), v);
}

export function weekTaskDone(m: MetaSave, id: WeekTaskId): boolean {
  return weekProgress(m, id) >= weekGoal(id);
}

/** The weekly tasks on offer: the tower one only once the tower is open. */
export function weekTasks(towerOpen: boolean): WeekTaskId[] {
  return WEEK_TASKS.filter((id) => id !== 'tower' || towerOpen);
}

export function claimWeekTask(m: MetaSave, id: WeekTaskId): number {
  const w = m.alchemy.week;
  if (w.claimed.includes(id) || !weekTaskDone(m, id)) return 0;
  w.claimed.push(id);
  w.done++;
  earnCrystals(m, weekReward(id));
  return weekReward(id);
}

export function weekClaimable(m: MetaSave, towerOpen: boolean): boolean {
  return weekTasks(towerOpen).some((id) => !m.alchemy.week.claimed.includes(id) && weekTaskDone(m, id));
}
