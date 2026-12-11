// The web shop page (shopPaid.ts): the paid cards between the freebies and the potions, … until
// the host's prices are in, owned cards ticked, the cover while a purchase is open.
import '../layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import { Container } from 'pixi.js';
import { t } from '../../i18n';
import { buttons, englishPage, texts } from '../../game/testWorld';
import { newMeta } from '../../sim/meta';
import { PillButton } from '../kit';
import { loggedActions } from './homeTestBits';
import type { Area } from './shared';
import { scrollShop, webShop } from './shopPaid';
import type { ShopCard, ShopView } from './types';

beforeAll(englishPage);

const PHONE: Area = { x: 0, y: 0, w: 1080, h: 1700, wide: false };
const WIDE: Area = { x: 0, y: 0, w: 2400, h: 1000, wide: true };

const card = (id: string, price: string | null, owned = false, tag?: string): ShopCard => ({ id, title: `T ${id}`, line: `L ${id}`, price, owned, tag });

function view(price: string | null, extra: Partial<ShopView> = {}): ShopView {
  return {
    head: 'Crystal shop',
    starter: card('starter', price),
    gems: [card('gems_s', price), card('gems_m', price, false, '+20%'), card('gems_l', price, false, '+50%')],
    noAds: card('noads', price),
    busy: false,
    note: null,
    restore: 'Restore purchases',
    ...extra,
  };
}

function draw(shop: ShopView, a: Area = PHONE) {
  scrollShop();
  const root = new Container();
  const { act, calls } = loggedActions();
  webShop(root, newMeta(), act, a, '2026-12-11', false, true, shop);
  return { root, calls, words: texts(root) };
}

const find = (root: Container, label: string): Container[] => {
  const out: Container[] = [];
  const walk = (c: Container) => {
    if (c.label === label) out.push(c);
    c.children.forEach(walk);
  };
  walk(root);
  return out;
};
const on = (b: Container) => (b as PillButton)['enabled'] as boolean;
const press = (b: Container) => b.emit('pointertap', { stopPropagation() {} } as never);

describe('the web shop page', () => {
  it.each([
    ['a phone', PHONE],
    ['a wide page', WIDE],
  ])('puts the freebies, the paid cards and the potions on %s', (_, a) => {
    const { words } = draw(view('$0.99'), a);
    for (const w of [t('store.daily'), 'Crystal shop', 'T starter', 'T gems_l', 'T noads', '+50%', 'Restore purchases', t('store.unlocks')]) {
      expect(words).toContain(w);
    }
  });

  it('waits on … with no tap until the prices are in', () => {
    const { root, calls } = draw(view(null));
    const waiting = buttons(root, '…');
    expect(waiting).toHaveLength(5);
    expect(waiting.every((b) => !on(b))).toBe(true);
    press(waiting[0]);
    expect(calls).toEqual([]);
  });

  it('buys and restores by the product id', () => {
    const { root, calls } = draw(view('$4.99'));
    press(find(root, 'buy_gems_m')[0]);
    press(find(root, 'restoreItems')[0]);
    expect(calls).toEqual([['buyItem', ['gems_m']], ['restoreItems', []]]);
  });

  it('ticks what is owned and says how the last purchase went', () => {
    const { root, words } = draw(view('$3.99', { noAds: card('noads', '$3.99', true), note: '+2000 crystals' }));
    expect(find(root, 'buy_noads')).toEqual([]);
    expect(words).toContain(t('store.owned'));
    expect(words).toContain('+2000 crystals');
  });

  it('covers the tab while a purchase is open', () => {
    const { root } = draw(view('$0.99', { busy: true }));
    expect(find(root, 'shopBusy')).toHaveLength(1);
    expect(on(find(root, 'buy_gems_s')[0])).toBe(false);
  });

  it('leaves out the rows the host does not sell', () => {
    const { words } = draw(view('$0.99', { starter: null, gems: [], noAds: null }));
    expect(words).not.toContain('T starter');
    expect(words).toContain('Restore purchases');
  });
});
