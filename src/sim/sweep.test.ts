import { describe, expect, it } from 'vitest';
import { gameDay } from './daily';
import { newMeta, parseMeta, runReward, type MetaSave } from './meta';
import { plannedKills, sweep, sweepAdOffered, sweepable, sweepByAd, sweepPay, sweepRun, sweepsLeft } from './sweep';
import { newSweep, parseSweep } from './sweepSave';
import { BALANCE } from './types';
import { waveCount } from './waves';

const DAY = '2026-12-08';
const NEXT = '2026-12-09';

/** A save with the first `cleared` stages won, each on `stars` stars. */
function save(cleared: number, stars = 3): MetaSave {
  const m = newMeta();
  m.cleared = cleared;
  m.stage = cleared + 1;
  for (let i = 0; i < cleared; i++) m.stars.normal[i] = stars;
  return m;
}

describe('sweep', () => {
  it('sweeps only a cleared stage won on three stars', () => {
    const m = save(4, 3);
    m.stars.normal[2] = 2;
    expect(sweepable(m, 1)).toBe(true);
    expect(sweepable(m, 3)).toBe(false);
    expect(sweepable(m, 5)).toBe(false);
    expect(sweepable(m, 0)).toBe(false);
    expect(sweep(m, 3, DAY)).toBe(0);
    expect(sweep(m, 5, DAY)).toBe(0);
    expect(m.sweep).toEqual(newSweep());
    expect(m.crystals).toBe(0);
  });

  it('pays a won battle there: every wave, its crowd, no first clear and no ×2', () => {
    const m = save(6);
    const run = sweepRun(6);
    expect(run).toEqual({ stage: 6, won: true, wave: waveCount(6), kills: plannedKills(6) });
    expect(plannedKills(6)).toBeGreaterThan(20);
    const won = runReward(m, run);
    expect(won.firstClear).toBe(false);
    expect(sweepPay(m, 6)).toBe(Math.round(won.crystals * BALANCE.shop.sweepShare));
    // the same battle as a first clear would pay more: a sweep never does
    expect(runReward(save(5), run).crystals).toBeGreaterThan(won.crystals);
    expect(sweepPay(m, 6)).toBeGreaterThan(sweepPay(m, 1));
    const before = m.crystals;
    expect(sweep(m, 6, DAY)).toBe(sweepPay(m, 6));
    expect(m.crystals - before).toBe(sweepPay(m, 6));
    expect(m.cleared).toBe(6);
  });

  it('gives the free sweeps a day, shared by every stage, then an ad each, a few a day', () => {
    const { sweeps, sweepAds } = BALANCE.shop;
    const m = save(5);
    expect(sweepsLeft(m, DAY)).toBe(sweeps);
    expect(sweepAdOffered(m, DAY)).toBe(false);
    expect(sweepByAd(m, 1, DAY)).toBe(0);
    for (let i = 0; i < sweeps; i++) expect(sweep(m, 1 + (i % 5), DAY)).toBeGreaterThan(0);
    expect(sweepsLeft(m, DAY)).toBe(0);
    expect(sweep(m, 2, DAY)).toBe(0);
    expect(sweepAdOffered(m, DAY)).toBe(true);
    for (let i = 0; i < sweepAds; i++) {
      expect(sweepByAd(m, 3, DAY)).toBe(sweepPay(m, 3));
      expect(sweepsLeft(m, DAY)).toBe(0);
    }
    expect(sweepAdOffered(m, DAY)).toBe(false);
    expect(sweepByAd(m, 3, DAY)).toBe(0);
    expect(m.sweep).toEqual({ day: DAY, used: sweeps + sweepAds, ads: sweepAds });
  });

  it('books no ad on a stage that cannot be swept', () => {
    const m = save(3);
    m.sweep = { day: DAY, used: BALANCE.shop.sweeps, ads: 0 };
    expect(sweepByAd(m, 7, DAY)).toBe(0);
    expect(m.sweep.ads).toBe(0);
  });

  it('starts each day afresh, and the day it stored counts in the game day', () => {
    const m = save(3);
    m.sweep = { day: DAY, used: BALANCE.shop.sweeps + BALANCE.shop.sweepAds, ads: BALANCE.shop.sweepAds };
    expect(sweepsLeft(m, NEXT)).toBe(BALANCE.shop.sweeps);
    expect(sweepAdOffered(m, NEXT)).toBe(false);
    expect(sweep(m, 2, NEXT)).toBeGreaterThan(0);
    expect(m.sweep).toEqual({ day: NEXT, used: 1, ads: 0 });
    // a clock turned back finds the stored day: nothing more today
    expect(gameDay(m, new Date(2026, 11, 1))).toBe(NEXT);
  });
});

describe('sweep save', () => {
  it('reads what fits and drops the rest', () => {
    expect(parseSweep(undefined)).toEqual(newSweep());
    expect(parseSweep('x')).toEqual(newSweep());
    expect(parseSweep({ day: DAY, used: 2, ads: 1 })).toEqual({ day: DAY, used: 2, ads: 1 });
    expect(parseSweep({ day: 5, used: 'a', ads: -2 })).toEqual(newSweep());
    const max = parseSweep({ day: DAY, used: 99, ads: 99 });
    expect(max).toEqual({ day: DAY, used: BALANCE.shop.sweeps + BALANCE.shop.sweepAds, ads: BALANCE.shop.sweepAds });
  });

  it('keeps the counts through a save, and an old save starts with none', () => {
    const m = save(2);
    sweep(m, 1, DAY);
    expect(parseMeta(JSON.stringify(m)).sweep).toEqual({ day: DAY, used: 1, ads: 0 });
    expect(parseMeta('{"cleared":3,"stage":4}').sweep).toEqual(newSweep());
  });
});
