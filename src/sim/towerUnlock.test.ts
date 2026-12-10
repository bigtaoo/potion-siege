// S18's batch 2 opens on the tower: amber, comet and charm are unlocked the first time an endless
// run reaches floors 40, 50 and 70 (or bought in the shop), and a save that got that high before
// this build gets them as it loads (ref/design/s18-units-batch2.md 六).
import { describe, expect, it } from 'vitest';
import { bookEndless } from './endless';
import { buyUnlock, heroUnlocked, newMeta, parseMeta, unlockPrice, unlockStage } from './meta';
import { floorUnlocks, unlockFloor } from './roster';
import { HERO_KINDS, LINEUP } from './types';

describe('tower unlocks', () => {
  it('opens amber, comet and charm on floors 40, 50 and 70, and no stage opens them', () => {
    expect([unlockFloor('amber'), unlockFloor('comet'), unlockFloor('charm')]).toEqual([40, 50, 70]);
    expect([unlockStage('amber'), unlockStage('comet'), unlockStage('charm')]).toEqual([null, null, null]);
    // every other potion opens on a stage or is in the starting four
    for (const k of HERO_KINDS) if (!['amber', 'comet', 'charm'].includes(k)) expect(unlockFloor(k), k).toBeNull();
    expect(floorUnlocks(49)).toEqual(['amber']);
    expect(floorUnlocks(70)).toEqual(['amber', 'comet', 'charm']);
  });

  it('unlocks a potion the first time a run reaches its floor, at the level a late unlock starts at', () => {
    const m = newMeta();
    for (const k of LINEUP) m.heroes[k] = 20;
    expect(bookEndless(m, 39).unlocked).toEqual([]);
    expect(heroUnlocked(m, 'amber')).toBe(false);
    expect(bookEndless(m, 40).unlocked).toEqual(['amber']);
    expect(heroUnlocked(m, 'amber')).toBe(true);
    expect(m.heroes.amber).toBe(10);
    // a later run passing two floors at once opens both; one below them opens nothing again
    expect(bookEndless(m, 72).unlocked).toEqual(['comet', 'charm']);
    expect(bookEndless(m, 75).unlocked).toEqual([]);
    expect(bookEndless(m, 30).unlocked).toEqual([]);
  });

  it('leaves a potion bought in the shop before its floor as it was', () => {
    const m = newMeta();
    m.crystals = 3000;
    expect(unlockPrice('charm')).toBe(3000);
    expect(buyUnlock(m, 'charm')).toBe(true);
    m.heroes.charm = 7;
    expect(bookEndless(m, 70).unlocked).toEqual(['amber', 'comet']);
    expect(m.heroes.charm).toBe(7);
  });

  it('sells the three in the shop after the dearest of batch 1', () => {
    expect([unlockPrice('amber'), unlockPrice('comet'), unlockPrice('charm')]).toEqual([2600, 2800, 3000]);
  });

  it('gives a save that reached the floors before this build its potions as it loads, once', () => {
    const old = newMeta();
    for (const k of LINEUP) old.heroes[k] = 16;
    old.endless.best = 55;
    const m = parseMeta(JSON.stringify(old));
    expect(heroUnlocked(m, 'amber') && heroUnlocked(m, 'comet')).toBe(true);
    expect(heroUnlocked(m, 'charm')).toBe(false);
    expect(m.heroes.amber).toBe(8);
    // loading the loaded save again changes nothing, a levelled one keeps its level
    m.heroes.amber = 12;
    const again = parseMeta(JSON.stringify(m));
    expect(again.unlocked).toEqual(m.unlocked);
    expect(again.heroes.amber).toBe(12);
  });
});
