import { describe, expect, it } from 'vitest';
import { cardsFor, cardsTo, RARITY } from './cards';
import { grantStarter, queueChest } from './cardSave';
import { fillFromShards, fillPrice, oddsNow, openChest, openPending, pileCap, pityLeft } from './chests';
import { buyHero, newMeta, parseMeta } from './meta';
import { unlockHero } from './roster';
import { BALANCE, HERO_KINDS, LINEUP, type HeroKind } from './types';

const sum = (r: Record<HeroKind, number>) => Object.values(r).reduce((a, b) => a + b, 0);

/** A save with every potion open. */
function allOpen() {
  const m = newMeta();
  for (const k of HERO_KINDS) unlockHero(m, k);
  return m;
}

describe('cards per level', () => {
  it('follow the bands by rarity, nothing at the top', () => {
    expect([1, 5, 6, 12, 33, 36, 39].map((l) => cardsFor('fire', l))).toEqual([3, 3, 6, 9, 23, 30, 30]);
    expect([1, 6, 36].map((l) => cardsFor('wind', l))).toEqual([2, 3, 15]);
    expect([1, 36].map((l) => cardsFor('metal', l))).toEqual([1, 8]);
    expect([1, 36, 40].map((l) => cardsFor('vine', l))).toEqual([1, 4, 0]);
    expect([cardsTo('fire', 40), cardsTo('poison', 40), cardsTo('light', 40), cardsTo('vine', 40)]).toEqual([550, 285, 152, 86]);
  });

  it('are needed besides crystals to level up, and paid when it does', () => {
    const m = newMeta();
    m.crystals = 1e4;
    expect(buyHero(m, 'fire')).toBe(false);
    m.cards.pile.fire = 4;
    expect(buyHero(m, 'fire')).toBe(true);
    expect([m.heroes.fire, m.cards.pile.fire]).toEqual([2, 1]);
  });
});

describe('opening a chest', () => {
  it('draws its cards among open potions only, the same way after a reload', () => {
    const m = newMeta();
    queueChest(m, 'gold');
    const copy = parseMeta(JSON.stringify(m));
    const [a] = openPending(m);
    const [b] = openPending(copy);
    expect(a).toEqual(b);
    expect(sum(a.cards) + sum(a.burst)).toBe(50);
    for (const k of HERO_KINDS) if (!LINEUP.includes(k)) expect(a.cards[k] + a.burst[k]).toBe(0);
    expect(m.cards.pending).toEqual([]);
    expect(m.cards.n).toBe(1);
  });

  it('passes a rarity with nothing open down to the next lower one', () => {
    expect(oddsNow(newMeta(), 'silver')).toEqual([100, 0, 0, 0]);
    const m = newMeta();
    unlockHero(m, 'poison');
    const common = BALANCE.cards.chests.silver.odds[0];
    expect(oddsNow(m, 'silver')).toEqual([common, 100 - common, 0, 0]);
    expect(oddsNow(allOpen(), 'silver')).toEqual(BALANCE.cards.chests.silver.odds);
  });

  it('turns cards past a pile cap of two levels into shards by rarity', () => {
    const m = newMeta();
    expect(pileCap(m, 'fire')).toBe(6);
    for (const k of LINEUP) m.cards.pile[k] = pileCap(m, k);
    const o = openChest(m, 'wood', 8);
    expect(sum(o.cards)).toBe(0);
    expect(o.shards).toBe(8);
    expect(m.cards.shards).toBe(8);
    m.heroes.fire = 40;
    expect(pileCap(m, 'fire')).toBe(0);
  });

  it('fires the epic pity on the 10th chest without one and the legendary on the 30th', () => {
    const m = allOpen();
    m.cards.sinceEpic = BALANCE.cards.pity.epic - 1;
    m.cards.sinceLeg = 0;
    // pity lifts only a chest's last card, never lowers it
    for (let i = 0; i < 200; i++) {
      m.cards.sinceEpic = BALANCE.cards.pity.epic - 1;
      const o = openChest(m, 'wood', 8);
      const high = HERO_KINDS.filter((k) => RARITY[k] === 'epic' || RARITY[k] === 'legendary').some((k) => o.cards[k] + o.burst[k] > 0);
      expect(high).toBe(true);
      expect(m.cards.sinceEpic).toBe(0);
    }
    m.cards.sinceLeg = BALANCE.cards.pity.legendary - 1;
    const o = openChest(m, 'wood', 8);
    expect(o.cards.vine + o.burst.vine + o.cards.umbra + o.burst.umbra).toBeGreaterThan(0);
    expect(m.cards.sinceLeg).toBe(0);
  });

  it('counts chests towards pity only while the rarity has a potion open, and never pouches', () => {
    const m = newMeta();
    for (let i = 0; i < 20; i++) openChest(m, 'wood', 8);
    expect([m.cards.sinceEpic, m.cards.sinceLeg]).toEqual([0, 0]);
    expect(pityLeft(m)).toEqual({ epic: null, legendary: null });
    unlockHero(m, 'light');
    openChest(m, 'pouch', 2);
    expect(m.cards.sinceEpic).toBe(0);
    openChest(m, 'wood', 1);
    expect(pityLeft(m).epic).toBeLessThanOrEqual(BALANCE.cards.pity.epic);
  });

  it('shows the starter chest without drawing it again', () => {
    const m = newMeta();
    grantStarter(m);
    const [o] = openPending(m);
    expect(o.id).toBe('starter');
    for (const k of LINEUP) expect([o.cards[k], m.cards.pile[k]]).toEqual([3, 3]);
    expect(m.cards.n).toBe(0);
  });

  it('draws evenly within a rarity, at about the chest odds', () => {
    const m = allOpen();
    const got = Object.fromEntries(HERO_KINDS.map((k) => [k, 0])) as Record<HeroKind, number>;
    for (const k of HERO_KINDS) m.cards.pile[k] = -1e9;
    for (let i = 0; i < 400; i++) {
      const o = openChest(m, 'pouch', 50);
      for (const k of HERO_KINDS) got[k] += o.cards[k];
    }
    const total = sum(got);
    const [common, rare] = BALANCE.cards.chests.pouch.odds;
    const share = (r: string) => HERO_KINDS.filter((k) => RARITY[k] === r).reduce((s, k) => s + got[k], 0) / total;
    expect(share('common')).toBeCloseTo(common / 100, 1);
    expect(share('rare')).toBeCloseTo(rare / 100, 1);
    expect(Math.abs(got.fire - got.ice) / got.fire).toBeLessThan(0.1);
  });
});

describe('shards', () => {
  it('buy the cards missing for the next level only, at the rarity price', () => {
    const m = newMeta();
    unlockHero(m, 'poison');
    m.cards.pile.poison = 1;
    m.cards.shards = 3;
    expect(fillPrice(m, 'poison')).toBe((cardsFor('poison', m.heroes.poison) - 1) * 4);
    expect(fillFromShards(m, 'poison')).toBe(false);
    m.cards.shards = 100;
    expect(fillFromShards(m, 'poison')).toBe(true);
    expect(m.cards.pile.poison).toBe(cardsFor('poison', m.heroes.poison));
    expect(fillFromShards(m, 'poison')).toBe(false);
    expect(fillFromShards(m, 'vine')).toBe(false);
  });
});
