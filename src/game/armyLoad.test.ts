import { afterEach, describe, expect, it, vi } from 'vitest';
import { ARMY } from '../sim/armyHooks';
import { KINDS2 } from '../sim/kinds2Hooks';

describe('armyLoad', () => {
  afterEach(() => {
    vi.doUnmock('../i18n/army');
    vi.resetModules();
  });

  it('holds back only a battle past chapter 1 or an endless run while the army is not in', async () => {
    const { waitsForArmy } = await import('./armyLoad');
    const on = ARMY.on;
    try {
      ARMY.on = null;
      expect(waitsForArmy({ stage: 10 })).toBe(false);
      expect(waitsForArmy({ stage: 11 })).toBe(true);
      expect(waitsForArmy({ stage: 1, endless: true })).toBe(true);
      // a lineup with one of S18's potions waits for theirs
      const k2 = KINDS2.on;
      KINDS2.on = null;
      ARMY.on = on;
      expect(waitsForArmy({ stage: 1, lineup: ['fire', 'ice', 'lightning', 'tide'] })).toBe(true);
      expect(waitsForArmy({ stage: 1, lineup: ['fire', 'ice', 'lightning', 'arcane'] })).toBe(false);
      KINDS2.on = k2;
      ARMY.on = null;
      ARMY.on = on;
      expect(waitsForArmy({ stage: 11 })).toBe(false);
    } finally {
      ARMY.on = on;
    }
  });

  it('loads the code and the words once, and tries again after a failed fetch', async () => {
    let fail = true;
    const words = vi.fn(() => (fail ? Promise.reject(new Error('offline')) : Promise.resolve()));
    vi.doMock('../i18n/army', () => ({ loadArmyWords: words }));
    const { loadArmyAll } = await import('./armyLoad');
    await expect(loadArmyAll()).rejects.toThrow('offline');
    fail = false;
    const again = loadArmyAll();
    expect(loadArmyAll()).toBe(again);
    await again;
    expect(words).toHaveBeenCalledTimes(2);
  });
});
