// The shop chunk's entry (entry.ts) against a fake game: the … cards then the host's prices, a
// purchase with the menu shut while it is open, restore, the launch's settle, the iap events.
import { beforeEach, describe, expect, it } from 'vitest';
import { newMeta } from '../sim/metaSchema';
import { applyRemote } from '../sim/remote';
import type { MetaSave } from '../sim/meta';
import type { ShopView } from '../view/home/types';
import { buyItem, launch, open, priceOf, resetShop, restore } from './entry';
import { fakePay, type FakePay } from './fakePay';
import type { ShopGame } from './gameShop';
import { resetLedger } from './ledger';

interface FakeGame {
  g: ShopGame;
  pay: FakePay;
  events: [string, Record<string, unknown>][];
  shops: (ShopView | null)[];
  refreshes: number;
  celebrated: number;
  menuDuringBuy: boolean[];
}

function game(m: MetaSave = newMeta(), sells = true): FakeGame {
  const pay = fakePay();
  pay.items = [
    { id: 'gems_s', price: '$0.99' },
    { id: 'noads', price: '$3.99' },
  ];
  const w: FakeGame = { g: null as never, pay, events: [], shops: [], refreshes: 0, celebrated: 0, menuDuringBuy: [] };
  const menu = { interactiveChildren: true };
  const homeUi = {
    tab: 'shop',
    get shop() {
      return w.shops[w.shops.length - 1] ?? null;
    },
    set shop(v: ShopView | null) {
      w.shops.push(v);
    },
  };
  w.g = {
    save: m,
    store: () => void w.menuDuringBuy.push(menu.interactiveChildren),
    platform: {
      payments: sells ? () => Promise.resolve(pay) : undefined,
      celebrate: () => void w.celebrated++,
      leaderboard: null,
    },
    analytics: { track: (name: string, props: Record<string, unknown>) => void w.events.push([name, props]) },
    homeUi,
    refresh: () => void w.refreshes++,
    now: () => new Date(Date.UTC(2026, 11, 11)),
    menu,
    flow: { home: true },
  } as unknown as ShopGame;
  return w;
}

beforeEach(() => {
  resetShop();
  resetLedger();
});

describe('the shop chunk', () => {
  it('shows … at once, then the host prices, only for what the host sells', async () => {
    const w = game();
    await open(w.g);
    expect(w.shops[0]?.gems.map((c) => c.price)).toEqual([null, null, null]);
    const last = w.shops[w.shops.length - 1]!;
    expect(last.gems.map((c) => [c.id, c.price])).toEqual([['gems_s', '$0.99']]);
    expect(last.noAds?.price).toBe('$3.99');
    expect(last.starter).toBeNull();
    expect(w.refreshes).toBeGreaterThan(0);
  });

  it('buys with the menu shut, says what came, celebrates and sends an iap event', async () => {
    const w = game();
    const before = w.g.save.crystals;
    await open(w.g);
    await buyItem(w.g, 'gems_s');
    expect(w.g.save.crystals).toBe(before + 2000);
    expect(w.menuDuringBuy).toEqual([false]);
    expect((w.g.menu as { interactiveChildren: boolean }).interactiveChildren).toBe(true);
    expect(w.celebrated).toBe(1);
    expect(w.shops.some((s) => s?.busy)).toBe(true);
    expect(w.g.homeUi.shop?.busy).toBe(false);
    expect(w.g.homeUi.shop?.note).toBe('+2000 crystals');
    expect(w.events).toContainEqual(['iap', { op: 'buy', product: 'gems_s', outcome: 'granted', host: 'playgama', run: 0 }]);
  });

  it('says so when the sheet is closed, and grants nothing', async () => {
    const w = game();
    w.pay.sheet = 'close';
    await buyItem(w.g, 'noads');
    expect(w.g.homeUi.shop?.note).toBe('Purchase cancelled.');
    expect(w.celebrated).toBe(0);
    expect(w.events[0][1].outcome).toBe('cancelled');
  });

  it('hands out at launch an order paid before a tab closed', async () => {
    const w = game();
    w.pay.open.push({ product: 'gems_s', order: 'lost', proof: 'p' });
    await launch(w.g);
    expect(w.g.save.iap.done).toEqual(['lost']);
    expect(w.pay.consumed).toEqual(['lost']);
    expect(w.events).toContainEqual(['iap', { op: 'settle', product: 'gems_s', outcome: 'granted', host: 'playgama', run: 0 }]);
    expect(w.refreshes).toBe(1);
  });

  it('restores what the host still lists, and says when there was nothing', async () => {
    const w = game();
    await restore(w.g);
    expect(w.g.homeUi.shop?.note).toBe('Nothing to restore.');
    w.pay.open.push({ product: 'noads', order: 'n1', proof: 'p' });
    await restore(w.g);
    expect(w.g.homeUi.shop?.noAds?.owned).toBe(true);
    expect(w.events[w.events.length - 1]?.[1].op).toBe('restore');
  });

  it('tells a price for the pass panel, null for what is not sold', async () => {
    const w = game();
    expect(await priceOf(w.g, 'noads')).toBe('$3.99');
    expect(await priceOf(w.g, 'pass')).toBeNull();
    resetShop();
    expect(await priceOf(game(newMeta(), false).g, 'noads')).toBeNull();
  });

  it('does nothing where the host does not sell', async () => {
    const w = game(newMeta(), false);
    await open(w.g);
    await launch(w.g);
    await buyItem(w.g, 'gems_s');
    expect(w.shops).toEqual([]);
    expect(w.events).toEqual([]);
  });

  it('sells nothing while the iap kill switch is off, but still settles paid orders at launch', async () => {
    const w = game();
    w.pay.open.push({ product: 'gems_s', order: 'paid', proof: 'p' });
    applyRemote({ id: 'off', set: { 'flags.iap': false } });
    try {
      await open(w.g);
      expect(await priceOf(w.g, 'noads')).toBeNull();
      expect(await buyItem(w.g, 'gems_s')).toBeNull();
      expect(w.shops).toEqual([]);
      await launch(w.g);
      expect(w.g.save.iap.done).toEqual(['paid']);
    } finally {
      applyRemote(null);
    }
  });
});
