// The crystals: what the workshop's upgrades cost and give, what a battle pays (more on later
// stages, a bonus for a win and for a first clear) and the result screen's ×2 ad on top.

import { chestCards, grantStarter, queueChest } from './cardSave';
import { chapterOf, isFinale, openChapterChest } from './chapters';
import { clearStage } from './climb';
import type { MetaSave, WorkshopId } from './metaSchema';
import { perkOf } from './rebrew';
import { heroUnlocked, stageUnlocks, unlockHero } from './roster';
import { workshopOpen } from './workshopOpen';
import { BALANCE, type HeroKind } from './types';

export function workshopCost(id: WorkshopId, level: number): number | null {
  const w = BALANCE.meta.workshop[id];
  if (level >= w.max) return null;
  return Math.round((w.base * w.growth ** level) / 5) * 5;
}

/** The workshop bonus at a level: a fraction for wall, crystals and the lab (every potion's
 *  damage), gold for startGold. */
export function workshopValue(id: WorkshopId, level: number): number {
  return BALANCE.meta.workshop[id].step * level;
}

export function buyWorkshop(m: MetaSave, id: WorkshopId): boolean {
  const cost = workshopCost(id, m.workshop[id]);
  if (cost === null || !workshopOpen(m, id) || !spendCrystals(m, cost)) return false;
  m.workshop[id]++;
  return true;
}

/** A rebrew pours the workshop back to nothing but a share (`keepLab`) of the lab's levels. */
export function resetWorkshop(m: MetaSave, keepLab: number): void {
  m.workshop = { wall: 0, startGold: 0, crystals: 0, lab: Math.floor(m.workshop.lab * keepLab) };
}

/** Pays crystals into the save: a battle, a chest, a task, a gift. */
export function earnCrystals(m: MetaSave, n: number): void {
  m.crystals += n;
}

/** Takes `cost` crystals out of the save; false (nothing changes) when it holds fewer. */
export function spendCrystals(m: MetaSave, cost: number): boolean {
  if (!(m.crystals >= cost)) return false;
  m.crystals -= cost;
  return true;
}

export interface RunResult {
  stage: number;
  won: boolean;
  wave: number;
  kills: number;
}

export interface Reward {
  crystals: number;
  /** True when this battle cleared its stage for the first time. */
  firstClear: boolean;
  /** Potions that first clear unlocked. */
  unlocked: HeroKind[];
  /** Crystals of the chapter chest this battle opened (its chapter's finale cleared the first
   *  time), on top of `crystals`; 0 without one. Never doubled by the ×2 ad. */
  chest?: number;
}

/** Crystals for a battle, won or lost: waves reached and kills, more on later stages, a bonus
 *  for winning and a bigger one the first time a stage is won. */
export function runReward(m: MetaSave, r: RunResult): Reward {
  const R = BALANCE.meta.reward;
  const firstClear = r.won && r.stage > m.cleared;
  let base = R.perWave * r.wave + Math.floor(r.kills / R.perKills) + (r.won ? R.winBonus : 0);
  base *= 1 + R.stageStep * (r.stage - 1);
  // after a rebrew the climb again opens its stages, but pays their bonus only past the old peak
  if (firstClear && r.stage > m.alchemy.rebrew.peak) base += R.firstClear * r.stage;
  const unlocked = firstClear ? stageUnlocks(r.stage).filter((k) => !heroUnlocked(m, k)) : [];
  return { crystals: Math.round(base * (1 + workshopValue('crystals', m.workshop.crystals) + perkOf(m, 'crystals'))), firstClear, unlocked };
}

/** Books a finished battle into the save; a first clear opens the next stage and moves to it. */
export function applyRun(m: MetaSave, r: RunResult, reward: Reward): void {
  earnCrystals(m, reward.crystals);
  m.bestWave = Math.max(m.bestWave, r.wave);
  if (reward.firstClear) clearStage(m, r.stage);
  for (const k of reward.unlocked) unlockHero(m, k);
}

/** Result screen ×2 ads a day. */
export const DOUBLES_PER_DAY = BALANCE.shop.doublesPerDay;

/** Result screen ×2 ads still on offer today (the day roll resets the count). */
export function doublesLeft(m: MetaSave): number {
  return Math.max(0, BALANCE.shop.doublesPerDay - m.daily.doubles);
}

/** What one battle has paid out. A revived battle ending again pays only what it earned on top,
 *  and the rewarded ×2 pays what was earned so far once more, once per battle and
 *  `doublesPerDay` times a day. */
export class Purse {
  /** Crystals the battle itself has earned. */
  paid = 0;
  /** Crystals the ×2 ad added. */
  bonus = 0;
  /** The ×2 has been offered and taken (or its ad failed): not offered again. */
  doubled = false;
  firstClear = false;
  unlocked: HeroKind[] = [];
  /** Crystals of the chapter chest this battle opened. */
  chest = 0;
  /** The win's pouch of cards is queued (once per battle). */
  pouch = false;

  /** Books a result screen's reward (a stage's, unless another mode passes its own); returns
   *  the crystals to pay now. */
  settle(m: MetaSave, r: RunResult, reward = runReward(m, r)): Reward {
    const gain = Math.max(0, reward.crystals - this.paid);
    this.paid += gain;
    this.firstClear ||= reward.firstClear;
    this.unlocked.push(...reward.unlocked);
    applyRun(m, r, { ...reward, crystals: gain });
    const chest = reward.firstClear && isFinale(r.stage) ? openChapterChest(m, chapterOf(r.stage)) : 0;
    this.chest += chest;
    // cards: the starter's from the first battle (stage 1), won or lost; a pouch for every win; a
    // wood chest for a first clear past the furthest stage before a rebrew (not stage 1, which had
    // the starter, nor a finale, whose chapter chest has cards); the home screen opens them
    if (r.stage === 1) grantStarter(m);
    if (r.won && !this.pouch) queueChest(m, 'pouch', chestCards('pouch', r.stage));
    this.pouch ||= r.won;
    if (reward.firstClear && r.stage > 1 && r.stage > m.alchemy.rebrew.peak && !isFinale(r.stage)) queueChest(m, 'wood');
    return { ...reward, crystals: gain, ...(chest > 0 && { chest }) };
  }

  /** The ×2 ad has ended (`ok`: it was watched); returns the crystals it paid. */
  double(m: MetaSave, ok: boolean): number {
    if (this.doubled) return 0;
    this.doubled = true;
    if (!ok || doublesLeft(m) <= 0 || this.paid <= 0) return 0;
    this.bonus = this.paid;
    earnCrystals(m, this.bonus);
    m.daily.doubles++;
    return this.bonus;
  }

  /** What the result screen shows. */
  get reward(): Reward {
    return { crystals: this.paid + this.bonus, firstClear: this.firstClear, unlocked: this.unlocked, ...(this.chest > 0 && { chest: this.chest }) };
  }
}

/** Which rewarded ads a result screen offers: the revive after a loss, once per battle, and the
 *  ×2 once per battle when there is something to double, no revive is on offer and today's ×2s
 *  are not used up (`capped`: it would be on offer but for that). */
export function endOffers(m: MetaSave, lost: boolean, revived: boolean, ads: boolean, purse: Purse): { revive: boolean; double: boolean; capped: boolean } {
  const revive = ads && lost && !revived;
  const due = ads && !revive && !purse.doubled && purse.paid > 0;
  const left = doublesLeft(m) > 0;
  return { revive, double: due && left, capped: due && !left };
}
