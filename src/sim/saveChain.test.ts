import { describe, expect, it } from 'vitest';
import { cardsFor } from './cards';
import { newCardSave } from './cardSave';
import { newIap } from './iapSave';
import { battleSetup, newMeta, parseMeta, SAVE_VERSION } from './meta';
import { newRunes } from './runeSave';
import { BALANCE, HERO_KINDS, type HeroKind } from './types';
import v1Save from './saveFixtures/v1-bb62eb5.json';
import v2Save from './saveFixtures/v2-da29a68.json';

// Saves written by older builds, read by this one in a single step (v1 or v2 -> v3 cards -> v4
// events -> v5 iap). The two fixtures are what `mb.save` held after bot battles played on those
// builds' own src/sim (git archive of the commit, a driver doing botAct + Purse.settle +
// recordEvents + bookStars + the daily/welcome claims + cheapest-first buys, then
// JSON.stringify): v2-da29a68 is the build live on Playgama since 2026-12-03 (8 battles),
// v1-bb62eb5 the one before save v2 (7856690^, 6 battles). They are frozen: never regenerate them.

const M = BALANCE.meta;

type Stored = typeof v2Save | typeof v1Save;

const FIXTURES: [string, Stored][] = [
  ['v1 (bb62eb5)', v1Save],
  ['v2 (da29a68, live)', v2Save],
];

describe.each(FIXTURES)('a %s save read by this build', (_, stored) => {
  const raw = JSON.stringify(stored);
  const m = parseMeta(raw);
  const heroes = stored.heroes as Partial<Record<HeroKind, number>>;
  const open = (k: HeroKind) => m.lineup.includes(k) || m.unlocked.includes(k);

  it('is the fixture it says it is', () => {
    expect(stored.v).toBeLessThan(3);
    expect(stored).not.toHaveProperty('cards');
    expect(stored.runs).toBeGreaterThan(0);
  });

  it('comes out at the current version with its progress kept', () => {
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.runs).toBe(stored.runs);
    expect(m.cleared).toBe(stored.cleared);
    expect(m.stage).toBe(stored.stage);
    expect(m.bestWave).toBe(stored.bestWave);
    expect(m.crystals).toBe(stored.crystals);
    for (const k of HERO_KINDS) expect(m.heroes[k], k).toBe(heroes[k] ?? 1);
    for (const [k, n] of Object.entries(stored.workshop)) expect(m.workshop[k as keyof typeof m.workshop], k).toBe(n);
    expect(m.unlocked).toEqual(stored.unlocked);
    expect(m.lineup).toEqual(stored.lineup);
    expect(m.tutorial).toBe(true);
    expect(m.stars.normal).toEqual(stored.stars.normal);
    // counts kept (newer ones join at 0), lists kept in this build's order
    const stats = m.achievements.stats as unknown as Record<string, unknown>;
    for (const [k, n] of Object.entries(stored.achievements.stats)) {
      if (Array.isArray(n)) expect([...(stats[k] as string[])].sort(), k).toEqual([...n].sort());
      else if (typeof n === 'object') expect(stats[k], k).toMatchObject(n);
      else expect(stats[k], k).toBe(n);
    }
  });

  it('gets the card migration once: each open potion below the top its next level, the starter done', () => {
    for (const k of HERO_KINDS) {
      const want = open(k) && m.heroes[k] < M.heroMax ? cardsFor(k, m.heroes[k]) : 0;
      expect(m.cards.pile[k], k).toBe(want);
    }
    expect(m.cards.starter).toBe(true);
    expect(m.cards.shards).toBe(0);
  });

  it('fields the same battle the old build did, cards or none', () => {
    expect(battleSetup(m)).toEqual(battleSetup({ ...m, cards: newCardSave() }));
  });

  it('starts the fields added after it empty', () => {
    expect(m.runes).toEqual(newRunes());
    expect(m.iap).toEqual(newIap());
    expect(m.live).toBeUndefined();
    expect(m.sweep).toEqual(newMeta().sweep);
  });

  it('reads back the same once this build has written it, with no second migration', () => {
    const again = parseMeta(JSON.stringify(m));
    expect(again).toEqual(m);
    // spent cards stay spent: a v5 save never gets the migration gift back
    const spent = { ...m, cards: { ...m.cards, pile: { ...newCardSave().pile } } };
    expect(parseMeta(JSON.stringify(spent)).cards.pile).toEqual(newCardSave().pile);
    // nor when its cards field is lost
    const lost: Record<string, unknown> = { ...m };
    delete lost.cards;
    const read = parseMeta(JSON.stringify(lost));
    expect(read.cards).toEqual({ ...newCardSave(), starter: true });
  });
});
