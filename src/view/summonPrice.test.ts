import { describe, expect, it, vi } from 'vitest';
import { t } from '../i18n';
import { Battle } from '../sim/battle';
import { BASE_SETUP } from '../sim/meta';
import { summonLook, summonPrice, upgradeLook } from './summonPrice';

describe('summonPrice', () => {
  it('shows the gold a summon costs', () => {
    const b = new Battle(1, BASE_SETUP);
    b.summonCost = () => 35;
    expect(summonPrice(b)).toBe('35');
  });

  it('reads Free for a free summon that can be taken', () => {
    const b = new Battle(1, { ...BASE_SETUP, freeSummons: 1 });
    expect(b.canSummon()).toBe(true);
    expect(summonPrice(b)).toBe(t('free'));
  });

  it('shows no price at all on a greyed-out free summon, never 0', () => {
    const b = new Battle(1, { ...BASE_SETUP, freeSummons: 1 });
    b.canSummon = () => false;
    expect(summonPrice(b)).toBe('');
  });

  it('reads Free while the first battle counts down to its next gift', () => {
    const b = new Battle(1, BASE_SETUP);
    b.giftLeft = () => 2;
    b.canSummon = () => false;
    b.summonCost = () => 0;
    expect(summonPrice(b)).toBe(t('free'));
  });
});

describe('summonLook', () => {
  it('is lit with its price when a tap summons, and short of gold darkened', () => {
    const b = new Battle(1, BASE_SETUP);
    b.gold = b.summonCost();
    expect(summonLook(b, false)).toEqual({ caption: t('summon'), price: `${b.summonCost()}`, state: 'ready' });
    b.gold = 0;
    expect(summonLook(b, false).state).toBe('poor');
  });

  it('is locked on a full grid, saying what to do, and while a gift is on its way', () => {
    const b = new Battle(1, BASE_SETUP);
    b.freeSlots = () => [];
    expect(summonLook(b, true)).toEqual({ caption: t('full.merge'), price: '', state: 'locked' });
    expect(summonLook(b, false).caption).toBe(t('full.upgrade'));
    const g = new Battle(1, BASE_SETUP);
    g.canSummon = () => false;
    g.summonCost = () => 0;
    g.giftLeft = () => 2;
    expect(summonLook(g, false)).toMatchObject({ price: t('free'), state: 'locked' });
  });

  it('is off while the battle is paused or over', () => {
    const b = new Battle(1, BASE_SETUP);
    const paused = vi.spyOn(b, 'paused', 'get').mockReturnValue(true);
    expect(summonLook(b, false).state).toBe('off');
    paused.mockRestore();
    b.result = 'lost';
    expect(summonLook(b, false).state).toBe('off');
  });
});

describe('upgradeLook', () => {
  it('is lit with gold for it, darkened without, off while paused', () => {
    const b = new Battle(1, BASE_SETUP);
    b.gold = b.upgradeCost();
    expect(upgradeLook(b)).toEqual({ caption: t('upgrade'), price: `${b.upgradeCost()}`, state: 'ready' });
    b.gold = 0;
    expect(upgradeLook(b).state).toBe('poor');
    vi.spyOn(b, 'paused', 'get').mockReturnValue(true);
    expect(upgradeLook(b).state).toBe('off');
  });
});
