// The shop tab drawn on its own (shopTab.ts): the freebies, the potions for sale and the ad-free
// strip, on a phone page and a wide one, read back by their English words.
import '../layout/measure';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import { buttons, englishPage, texts } from '../../game/testWorld';
import { AD_CRYSTALS, ADS_PER_DAY, newMeta, unlockPrice, type MetaSave } from '../../sim/meta';
import { HERO_KINDS, type HeroKind } from '../../sim/types';
import { PillButton } from '../kit';
import { loggedActions } from './homeTestBits';
import type { HomeExtras } from './types';
import type { Area } from './shared';
import { shopTab } from './shopTab';

// every potion locked, the four the game starts with too: three to a row, and cards with no price
const lockAll = vi.hoisted(() => ({ on: false }));
vi.mock('../../sim/meta', async (orig) => {
  const real = await orig<typeof import('../../sim/meta')>();
  return { ...real, heroUnlocked: (m: MetaSave, k: never) => !lockAll.on && real.heroUnlocked(m, k) };
});

beforeAll(englishPage);
beforeEach(() => {
  lockAll.on = false;
});

const TODAY = '2026-10-28';
const PHONE: Area = { x: 0, y: 0, w: 1080, h: 1700, wide: false };
const WIDE: Area = { x: 0, y: 0, w: 2400, h: 1000, wide: true };

/** A save with every potion open (`open`), only the starting four, or those and `extra`. */
function save(open = false, crystals = 0, extra: HeroKind[] = []): MetaSave {
  const m = newMeta();
  m.crystals = crystals;
  m.unlocked = open ? ['poison', 'wind', 'light', 'metal', 'vine', 'tide', 'stone', 'umbra', 'amber', 'comet', 'charm'] : extra;
  return m;
}

function draw(m: MetaSave, a: Area, ads: boolean, hosted: boolean, adFree: HomeExtras['adFree'] | null = null) {
  const root = new Container();
  const { act, calls } = loggedActions();
  shopTab(root, m, act, a, TODAY, ads, hosted, adFree);
  return { root, calls, words: texts(root) };
}

/** The one pill button reading `caption`. */
function pill(root: Container, caption: string): PillButton {
  const found = buttons(root, caption);
  expect(found, `one button "${caption}"`).toHaveLength(1);
  return found[0] as PillButton;
}
const on = (b: PillButton) => b['enabled'] as boolean;
const press = (b: Container) => b.emit('pointertap', { stopPropagation() {} } as never);

function all(root: Container, test: (c: Container) => boolean): Container[] {
  const out: Container[] = [];
  const walk = (c: Container) => {
    if (test(c)) out.push(c);
    c.children.forEach(walk);
  };
  walk(root);
  return out;
}

describe('the freebies alone, every potion open', () => {
  it.each([
    ['a phone', PHONE],
    ['a wide page', WIDE],
  ])('show the chest and the ad on %s', (_, a) => {
    const { root, words, calls } = draw(save(true), a, true, true);
    expect(words).toContain(t('store.daily'));
    expect(words).not.toContain(t('store.unlocks'));
    expect(words).toContain(t('store.ad.desc', { n: ADS_PER_DAY, total: ADS_PER_DAY }));
    press(pill(root, t('reward', { n: AD_CRYSTALS })));
    press(pill(root, t('store.open')));
    expect(calls.map((c) => c[0])).toEqual(['watchAd', 'claimChest']);
  });

  it.each([
    ['a phone', PHONE],
    ['a wide page', WIDE],
  ])('leave the ad card out on %s where the host has no ads', (_, a) => {
    const { root, words } = draw(save(true), a, false, false);
    expect(words).not.toContain(t('store.ad.name'));
    expect(words).toContain(t('store.chest.name'));
    expect(on(pill(root, t('store.open')))).toBe(true);
  });

  it.each([
    ['a phone', PHONE],
    ['a wide page', WIDE],
  ])("fill the room on %s with the chests' odds, a tap on them opening the chests panel", (_, a) => {
    const { root, words, calls } = draw(save(true), a, true, true);
    const board = all(root, (c) => c.label === 'shopOdds');
    expect(board).toHaveLength(1);
    expect(words).toContain(t('cards.rarity.legendary'));
    // the board is the way in: no second Chests button on the freebies
    expect(all(root, (c) => c.label === 'chestsOpen')).toHaveLength(0);
    press(board[0]!);
    expect(calls).toContainEqual(['panel', ['chests']]);
  });

  it('keep the freebies alone, with their Chests button, where a short page has no room for the odds', () => {
    const { root } = draw(save(true), { ...PHONE, h: 1100 }, true, true);
    expect(all(root, (c) => c.label === 'shopOdds')).toHaveLength(0);
    expect(all(root, (c) => c.label === 'chestsOpen')).toHaveLength(1);
  });

  it('put tomorrow on the chest once it was opened today', () => {
    const m = save(true);
    m.shop.chestDay = TODAY;
    const { root } = draw(m, PHONE, false, false);
    expect(on(pill(root, t('tomorrow')))).toBe(false);
  });
});

describe('the ad card', () => {
  it('waits on a turning spinner while the host has ads but none is loaded', () => {
    const { root, calls } = draw(save(), PHONE, false, true);
    const [wait] = all(root, (c) => c.label === 'adLoading') as PillButton[];
    expect(on(wait)).toBe(false);
    press(wait);
    expect(calls).toEqual([]);
    const spin = wait.children.find((c) => c instanceof Graphics && c.onRender) as Graphics;
    spin.onRender!(null as never);
    expect(spin.rotation).toBeGreaterThanOrEqual(0);
    expect(spin.rotation).toBeLessThan(Math.PI * 2);
  });

  it('says tomorrow, greyed, once today\'s ads are used up', () => {
    const m = save();
    m.shop.adDay = TODAY;
    m.shop.ads = ADS_PER_DAY;
    const { root, words } = draw(m, PHONE, true, true);
    expect(words).toContain(t('store.ad.desc', { n: 0, total: ADS_PER_DAY }));
    expect(on(pill(root, t('tomorrow')))).toBe(false);
  });
});

describe('the potions for sale', () => {
  it.each([
    ['a phone with ads', PHONE, true],
    ['a phone without', PHONE, false],
    ['a wide page with ads', WIDE, true],
    ['a wide page without', WIDE, false],
  ])('sell the two locked ones on %s, priced against the crystals', (_, a, ads) => {
    const poison = unlockPrice('poison')!;
    // the late nine bought, so only poison and wind are left
    const late = ['light', 'metal', 'vine', 'tide', 'stone', 'umbra', 'amber', 'comet', 'charm'] as HeroKind[];
    const { root, words, calls } = draw(save(false, poison, late), a, ads, ads);
    expect(words).toContain(t('store.unlocks'));
    expect(words).toContain(t('hero.poison'));
    expect(words).toContain(t('hero.wind'));
    const buy = pill(root, String(poison));
    const dear = pill(root, String(unlockPrice('wind')));
    expect(on(buy)).toBe(true);
    expect(on(dear)).toBe(false);
    press(buy);
    press(dear);
    expect(calls).toEqual([['unlock', ['poison']]]);
    expect(words.join(' ')).toContain(t('unlockAt', { n: 5 }).split('\n')[0]);
  });

  it.each([
    ['a phone', PHONE, true],
    ['a wide page', WIDE, true],
  ])('sell only the next three of the eight locked on %s, in the order they open', (_, a, ads) => {
    const { root, words } = draw(save(false, 99999), a, ads, ads);
    for (const k of ['poison', 'wind', 'tide'] as const) {
      expect(words).toContain(t(`hero.${k}`));
      expect(on(pill(root, String(unlockPrice(k))))).toBe(true);
    }
    for (const k of ['light', 'metal', 'vine'] as const) expect(words).not.toContain(t(`hero.${k}`));
  });

  it('sell the later ones by the stage they open at, not the order they were made in', () => {
    const m = save(false, 99999);
    m.unlocked = ['poison', 'wind', 'light', 'metal'];
    const { words } = draw(m, PHONE, true, true);
    for (const k of ['tide', 'stone', 'umbra'] as const) expect(words).toContain(t(`hero.${k}`));
    expect(words).not.toContain(t('hero.vine'));
  });

  it("sell the tower's three after every stage's, saying the floor that opens each", () => {
    const m = save(false, 99999);
    m.unlocked = ['poison', 'wind', 'light', 'metal', 'vine', 'tide', 'stone'];
    const { words } = draw(m, PHONE, true, true);
    for (const k of ['umbra', 'amber', 'comet'] as const) expect(words).toContain(t(`hero.${k}`));
    expect(words).not.toContain(t('hero.charm'));
    const all = words.join(' ');
    for (const n of [40, 50]) expect(all).toContain(t('unlockFloor', { n }).split(' ').slice(0, 2).join(' '));
    expect(on(pill(draw(m, PHONE, true, true).root, String(unlockPrice('comet'))))).toBe(true);
  });

  it.each([
    ['a phone', PHONE, true],
    ['a wide page', WIDE, true],
    ['a wide page without ads', WIDE, false],
  ])('go three to a row on %s, the starting ones without a price or a stage', (_, a, ads) => {
    lockAll.on = true;
    const { root, words } = draw(save(), a, ads, ads);
    // everything locked: the first three, the starting ones, shown as locked with no stage or price
    for (const k of HERO_KINDS.slice(0, 3)) expect(words).toContain(t(`hero.${k}`));
    expect(words).not.toContain(t('hero.poison'));
    expect(all(root, (c) => c instanceof PillButton && buttons(c, String(unlockPrice('poison'))).length > 0)).toHaveLength(0);
    expect(words.filter((w) => w === t('codex.locked'))).toHaveLength(3);
  });
});

describe('the ad-free strip', () => {
  it('sells the card at its price, with Restore under the line', () => {
    const { root, words, calls } = draw(save(true), PHONE, false, false, { price: '€2.99', owned: false, note: null });
    expect(words).toContain(t('store.adFree.name'));
    expect(words).toContain(t('store.adFree.desc'));
    expect(on(pill(root, '€2.99'))).toBe(true);
    press(pill(root, '€2.99'));
    press(all(root, (c) => texts(c).join() === t('store.adFree.restore') && c.listenerCount('pointertap') > 0)[0]);
    expect(calls.map((c) => c[0])).toEqual(['buyAdFree', 'restoreAdFree']);
  });

  it('waits on the price with the button off, and shows a note instead of the line', () => {
    const { root, words } = draw(save(), WIDE, true, true, { price: null, owned: false, note: 'Restored' });
    expect(words).toContain('Restored');
    expect(words).not.toContain(t('store.adFree.desc'));
    expect(on(pill(root, '…'))).toBe(false);
  });

  it('says owned, with no button and no Restore, once bought', () => {
    const { root, words } = draw(save(), PHONE, true, true, { price: '€2.99', owned: true, note: null });
    expect(words).toContain(t('store.owned'));
    expect(words).not.toContain(t('store.adFree.restore'));
    expect(buttons(root, '€2.99')).toEqual([]);
  });
});
