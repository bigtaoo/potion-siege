import { describe, expect, it } from 'vitest';
import { buyUnlock, newMeta, parseMeta, unlockHero, unlockStage } from './meta';
import { unlockLevel } from './heroUnlock';
import { liftUnlocked } from './roster';
import { BALANCE, LINEUP } from './types';

describe('a potion unlocked late', () => {
  it('starts at half the open potions\' average level', () => {
    const m = newMeta();
    for (const k of LINEUP) m.heroes[k] = 20;
    m.heroes.fire = 30; // average of the open four: (20 * 3 + 30) / 4 = 22.5
    const kind = (['arcane', 'fire', 'ice', 'lightning', 'poison', 'wind'] as const).find((k) => !LINEUP.includes(k))!;
    expect(unlockLevel(m, kind)).toBe(11);
    expect(unlockHero(m, kind)).toBe(true);
    expect(m.heroes[kind]).toBe(11);
    // unlocking again changes nothing
    m.heroes[kind] = 2;
    expect(unlockHero(m, kind)).toBe(false);
    expect(m.heroes[kind]).toBe(2);
  });

  it('never lowers a level and never passes the cap', () => {
    const m = newMeta();
    const kind = (['arcane', 'fire', 'ice', 'lightning', 'poison', 'wind'] as const).find((k) => !LINEUP.includes(k))!;
    m.heroes[kind] = 5;
    liftUnlocked(m, kind); // the starting four at level 1
    expect(m.heroes[kind]).toBe(5);
    for (const k of LINEUP) m.heroes[k] = 10_000;
    expect(unlockLevel(m, kind)).toBe(BALANCE.meta.heroMax);
  });

  it('applies to a potion bought in the shop too', () => {
    const m = newMeta();
    for (const k of LINEUP) m.heroes[k] = 16;
    m.crystals = 1e9;
    const kind = (['arcane', 'fire', 'ice', 'lightning', 'poison', 'wind'] as const).find((k) => !LINEUP.includes(k))!;
    if (buyUnlock(m, kind)) expect(m.heroes[kind]).toBe(8);
  });

  it('lifts the ones an older save earns on load, from the potions it had open', () => {
    // a save from before the light and the quicksilver, past both their stages
    const old = { ...newMeta(), cleared: 35, unlocked: ['poison', 'wind'] } as Record<string, unknown>;
    old.heroes = { arcane: 23, fire: 26, ice: 23, lightning: 24, poison: 24, wind: 24 };
    const m = parseMeta(JSON.stringify(old));
    expect(unlockStage('light')).toBeLessThanOrEqual(35);
    expect(unlockStage('metal')).toBeLessThanOrEqual(35);
    // S18's tide (15), stone (25) and umbra (35) too, as the light and the quicksilver before them
    expect(m.unlocked).toEqual(['poison', 'wind', 'light', 'metal', 'tide', 'stone', 'umbra']);
    // (23 + 26 + 23 + 24 + 24 + 24) / 6 = 24, halved; the other new one not counted
    expect(m.heroes.light).toBe(12);
    expect(m.heroes.metal).toBe(12);
    expect(m.heroes.vine).toBe(1);
    // and a reload keeps the levels as they are
    m.heroes.light = 3;
    expect(parseMeta(JSON.stringify(m)).heroes.light).toBe(3);
  });
});
