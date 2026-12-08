// Sweeping a three-star stage: its battle's crystals paid at once, without fighting it again.
// `shop.sweeps` free sweeps a day, shared by every three-star stage, and one more for each
// rewarded ad, `shop.sweepAds` of those a day. A sweep pays what a won battle on that stage pays
// (runReward on its every wave and its planned crowd), never a first clear's bonus and never the
// result screen's ×2, times `shop.sweepShare`. Days are local calendar dates passed in, counted
// like the shop's ads: a stored day behind today reads as nothing used yet.

import { runReward, earnCrystals, type RunResult } from './economy';
import { chestCards, queueChest } from './cardSave';
import type { MetaSave } from './metaSchema';
import type { SweepSave } from './sweepSave';
import { stageModifiers } from './chapters';
import { Prng } from './math/prng';
import { hash } from './rng';
import { stageStars } from './stars';
import { BALANCE } from './types';
import { planWave, waveCount } from './waves';

/** Today's counts: nothing used on a day after the stored one. */
function todays(m: MetaSave, today: string): SweepSave {
  return today > m.sweep.day ? { day: today, used: 0, ads: 0 } : m.sweep;
}

/** Whether `stage` can be swept: a normal stage won with three stars. */
export function sweepable(m: MetaSave, stage: number): boolean {
  return stage >= 1 && stage <= m.cleared && stageStars(m, stage) >= 3;
}

/** Sweeps left today without an ad. */
export function sweepsLeft(m: MetaSave, today: string): number {
  const s = todays(m, today);
  return Math.max(0, BALANCE.shop.sweeps + s.ads - s.used);
}

/** Whether an ad would buy one more sweep now: none left and today's ads for it not used up. */
export function sweepAdOffered(m: MetaSave, today: string): boolean {
  return sweepsLeft(m, today) <= 0 && todays(m, today).ads < BALANCE.shop.sweepAds;
}

const kills = new Map<number, number>();

/** The crowd a stage plans over its waves (its own twists, one fixed roll): the kills a won
 *  battle on it is paid for. */
export function plannedKills(stage: number): number {
  let n = kills.get(stage);
  if (n === undefined) {
    const rng = new Prng(hash(`sweep${stage}`));
    const mods = stageModifiers(stage) ?? {};
    n = 0;
    for (let w = 1; w <= waveCount(stage); w++) n += planWave(w, rng, stage, mods).length;
    kills.set(stage, n);
  }
  return n;
}

/** The won battle a sweep of `stage` counts as. */
export function sweepRun(stage: number): RunResult {
  return { stage, won: true, wave: waveCount(stage), kills: plannedKills(stage) };
}

/** The crystals a sweep of `stage` pays: a won battle there, no first-clear bonus, no ×2. */
export function sweepPay(m: MetaSave, stage: number): number {
  // runReward pays a first clear only past `cleared`, which a swept stage never is
  return Math.round(runReward(m, sweepRun(stage)).crystals * BALANCE.shop.sweepShare);
}

/** Sweeps `stage`: books one of today's and pays; 0 (nothing changes) when the stage cannot be
 *  swept or none is left today. */
export function sweep(m: MetaSave, stage: number, today: string): number {
  if (!sweepable(m, stage) || sweepsLeft(m, today) <= 0) return 0;
  m.sweep = { ...todays(m, today), used: todays(m, today).used + 1 };
  const n = sweepPay(m, stage);
  earnCrystals(m, n);
  // a sweep is a won battle: its pouch of cards
  queueChest(m, 'pouch', chestCards('pouch', stage));
  return n;
}

/** A rewarded ad for a sweep was watched to the end: one more sweep today, used on `stage` at
 *  once; returns what it paid (0 and nothing booked when no ad was on offer or the stage cannot
 *  be swept). */
export function sweepByAd(m: MetaSave, stage: number, today: string): number {
  if (!sweepable(m, stage) || !sweepAdOffered(m, today)) return 0;
  const s = todays(m, today);
  m.sweep = { ...s, ads: s.ads + 1 };
  return sweep(m, stage, today);
}
