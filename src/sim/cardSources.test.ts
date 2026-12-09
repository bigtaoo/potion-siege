import { describe, expect, it } from 'vitest';
import { cardsTo } from './cards';
import { chestCards } from './cardSave';
import { claimBonus } from './daily';
import { adChestReady, claimAdChest, claimChest, newMeta, Purse, type MetaSave } from './meta';
import { rebrew } from './rebrew';
import { SAVES } from './setupCatalog';
import { openStarChests } from './starChest';
import { sweep } from './sweep';
import { BALANCE, HERO_KINDS, LINEUP } from './types';

// Where chests of cards come from (ref/design/s17-collection.md section 4): each source only
// queues its chest; the screens that show them open the queue.

const DAY = '2026-12-08';
const ids = (m: MetaSave) => m.cards.pending.map((p) => `${p.id}:${p.n}`);
const win = (stage: number) => ({ stage, won: true, wave: 10, kills: 0 });

describe('chest sources', () => {
  it('queue one pouch per won battle, sized by the stage, and none for a loss', () => {
    const m = newMeta();
    m.cleared = 30;
    new Purse().settle(m, { stage: 3, won: false, wave: 4, kills: 0 });
    expect(m.cards.pending).toEqual([]);
    const purse = new Purse();
    purse.settle(m, win(25));
    // a revive that wins again settles twice, still one pouch
    purse.settle(m, win(25));
    new Purse().settle(m, win(3));
    expect(ids(m)).toEqual([`pouch:${chestCards('pouch', 25) + chestCards('pouch', 3)}`]);
  });

  it('give stage 1 its starter at once, a wood chest for a first clear, the chapter chest for a finale', () => {
    const m = newMeta();
    new Purse().settle(m, win(1));
    expect(ids(m)).toEqual(['starter:3', 'pouch:2']);
    for (const k of LINEUP) expect(m.cards.pile[k]).toBe(BALANCE.cards.starter);
    m.cards.pending = [];
    m.cleared = 1;
    new Purse().settle(m, win(2));
    expect(ids(m)).toEqual(['pouch:2', 'wood:8']);
    m.cards.pending = [];
    m.cleared = 9;
    new Purse().settle(m, win(10));
    expect(ids(m)).toEqual(['chapter:100', 'pouch:2']);
  });

  it('give the starter on a lost first battle too, and never twice', () => {
    const m = newMeta();
    new Purse().settle(m, { stage: 1, won: false, wave: 3, kills: 0 });
    expect(ids(m)).toEqual(['starter:3']);
    for (const k of LINEUP) expect(m.cards.pile[k]).toBe(BALANCE.cards.starter);
    m.cards.pending = [];
    new Purse().settle(m, win(1));
    expect(ids(m)).toEqual(['pouch:2']);
    for (const k of LINEUP) expect(m.cards.pile[k]).toBe(BALANCE.cards.starter);
  });

  it('give no first-clear wood chest again for the stages a rebrew cleared before', () => {
    const m = newMeta();
    m.cards.starter = true;
    m.alchemy.rebrew.peak = 24;
    m.cleared = 1;
    new Purse().settle(m, win(2));
    expect(ids(m)).toEqual(['pouch:2']);
    m.cards.pending = [];
    m.cleared = 24;
    new Purse().settle(m, win(25));
    expect(ids(m)).toEqual([`pouch:${chestCards('pouch', 25)}`, 'wood:8']);
  });

  it('put a silver chest with the shop daily chest and with the ad chest, once a day each', () => {
    const m = newMeta();
    claimChest(m, DAY);
    claimChest(m, DAY);
    expect(adChestReady(m, DAY)).toBe(true);
    expect(claimAdChest(m, DAY)).toBe(true);
    expect(claimAdChest(m, DAY)).toBe(false);
    expect(adChestReady(m, '2026-12-09')).toBe(true);
    expect(ids(m)).toEqual(['silver:20', 'silver:20']);
  });

  it('put a wood chest with the daily all-done bonus and a pouch with a sweep', () => {
    const m = newMeta();
    m.daily.tasks = [{ id: 'kills', progress: 0, claimed: true }] as unknown as typeof m.daily.tasks;
    claimBonus(m);
    m.cleared = 30;
    for (let i = 0; i < 30; i++) m.stars.normal[i] = 3;
    sweep(m, 21, DAY);
    expect(ids(m)).toEqual(['wood:8', `pouch:${chestCards('pouch', 21)}`]);
  });

  it('put a chest in each star tier of a chapter: wood, silver, gold', () => {
    const m = newMeta();
    m.cleared = 10;
    for (let i = 0; i < 10; i++) m.stars.normal[i] = 3;
    openStarChests(m, 1);
    expect(ids(m)).toEqual(['wood:8', 'silver:20', 'gold:50']);
  });
});

describe('rebrew', () => {
  it('gives every card the levels took back to the piles', () => {
    const m = SAVES.maxed();
    m.cleared = Math.max(m.cleared, BALANCE.alchemy.rebrew.from);
    const levels = { ...m.heroes };
    const fresh = newMeta();
    for (const k of HERO_KINDS) m.cards.paid[k] = cardsTo(k, levels[k]) - cardsTo(k, fresh.heroes[k]);
    const before = { ...m.cards.pile };
    rebrew(m, fresh);
    for (const k of HERO_KINDS) {
      expect(m.cards.pile[k] - before[k]).toBe(cardsTo(k, levels[k]) - cardsTo(k, fresh.heroes[k]));
      expect(m.cards.paid[k]).toBe(0);
    }
  });

  it('gives none back for levels that took no cards (bought before cards)', () => {
    const m = SAVES.maxed();
    m.cleared = Math.max(m.cleared, BALANCE.alchemy.rebrew.from);
    m.cards.paid.fire = 12;
    const before = { ...m.cards.pile };
    rebrew(m, newMeta());
    for (const k of HERO_KINDS) expect(m.cards.pile[k] - before[k]).toBe(k === 'fire' ? 12 : 0);
  });
});
