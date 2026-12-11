import { beforeEach, describe, expect, it } from 'vitest';
import type { Unsent } from '../../sim/iapSave';
import { owns } from '../../sim/iapSave';
import type { MetaSave } from '../../sim/meta';
import { newMeta } from '../../sim/metaSchema';
import type { Payments } from '../../platform/types';
import { buy, resetLedger, settle, type ShopHost } from '../ledger';
import { playgamaPay } from './playgamaPay';
import { yandexPay } from './yandexPay';

// S21's finish line with each host's own adapter over a sandbox-like store (the host keeps its
// list of paid, unconsumed and permanent orders): one purchase, one restore on a fresh save, and an
// order paid while the tab closed (or the network was gone) handed out at the next launch, once.

interface Store {
  open: Record<string, unknown>[];
  consumed: string[];
  n: number;
  /** The next purchase is paid at the host, then the tab closes before the game hears of it. */
  lost: boolean;
}

/** Bridge's payments as Playgama's sandbox answers them: one unconsumed purchase per product. */
function playgama(s: Store): Payments {
  return playgamaPay({
    purchase(id: string) {
      const r = { id, orderId: `PG-${s.n++}` };
      s.open.push(r);
      return s.lost ? new Promise(() => {}) : Promise.resolve(r);
    },
    consumePurchase(id: string) {
      s.consumed.push(id);
      s.open = s.open.filter((o) => o.id !== id);
      return Promise.resolve();
    },
    getCatalog: () => Promise.resolve([]),
    getPurchases: () => Promise.resolve(s.open.slice()),
  }, () => {})!;
}

/** Yandex's signed payments as its test purchases answer them: consumed by token. */
function yandex(s: Store): Payments {
  return yandexPay({
    purchase({ id }: { id: string }) {
      const r = { productID: id, purchaseToken: `ya-${s.n++}`, signature: 'sig' };
      s.open.push(r);
      return s.lost ? new Promise(() => {}) : Promise.resolve(r);
    },
    consumePurchase(t: string) {
      s.consumed.push(t);
      s.open = s.open.filter((o) => o.purchaseToken !== t);
      return Promise.resolve();
    },
    getCatalog: () => Promise.resolve([]),
    getPurchases: () => Promise.resolve(Object.assign(s.open.slice(), { signature: 'sig' })),
  }, () => {})!;
}

function device(pay: Payments, m: MetaSave = newMeta()): ShopHost & { m: MetaSave; sent: Unsent[]; down: boolean } {
  const h = {
    m,
    sent: [] as Unsent[],
    down: false,
    pay,
    save: () => h.m,
    store() {},
    now: () => Date.UTC(2026, 11, 11),
    send(u: Unsent) {
      if (h.down) return Promise.resolve('later' as const);
      h.sent.push(u);
      return Promise.resolve('ok' as const);
    },
  };
  return h;
}

const newStore = (): Store => ({ open: [], consumed: [], n: 1, lost: false });
const tick = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => resetLedger());

describe.each([
  ['playgama', playgama],
  ['yandex', yandex],
] as const)('%s, end to end', (host, make) => {
  it('buys once: crystals in, the order consumed and sent to our server', async () => {
    const s = newStore();
    const d = device(make(s));
    const c0 = d.m.crystals;
    expect((await buy(d, 'gems_s')).outcome).toBe('granted');
    await tick();
    expect(d.m.crystals - c0).toBe(2000);
    expect(s.open).toEqual([]);
    expect(s.consumed).toHaveLength(1);
    expect(d.sent.map((u) => u.product)).toEqual(['gems_s']);
    expect(d.sent[0].platform).toBe(host);
    // nothing more at the next launch
    expect((await settle(d))?.granted).toEqual([]);
    expect(d.m.crystals - c0).toBe(2000);
  });

  it('restores the ad-free card on a fresh save, never consuming it', async () => {
    const s = newStore();
    expect((await buy(device(make(s)), 'noads')).outcome).toBe('granted');
    const fresh = device(make(s));
    expect(owns(fresh.m.iap, 'noads')).toBe(false);
    expect((await settle(fresh))?.granted.map((g) => g.product)).toEqual(['noads']);
    expect(owns(fresh.m.iap, 'noads')).toBe(true);
    expect(s.consumed).toEqual([]);
    expect((await buy(fresh, 'noads')).outcome).toBe('owned');
  });

  it('keeps an order paid while the tab closed and the server was out of reach, and hands it out once', async () => {
    const s = newStore();
    s.lost = true;
    const first = device(make(s));
    void buy(first, 'gems_l');
    await tick();
    expect(first.m.crystals).toBe(newMeta().crystals);
    // the next launch: the game restarts from the same save, offline to our server
    resetLedger();
    s.lost = false;
    const again = device(make(s), first.m);
    again.down = true;
    expect((await settle(again))?.granted.map((g) => g.product)).toEqual(['gems_l']);
    expect(again.m.crystals - newMeta().crystals).toBe(30000);
    expect(s.open).toEqual([]);
    expect(again.m.iap.unsent).toHaveLength(1);
    // back online: sent, and a further settle gives nothing
    again.down = false;
    expect((await settle(again))?.granted).toEqual([]);
    await tick();
    expect(again.sent.map((u) => u.product)).toEqual(['gems_l']);
    expect(again.m.iap.unsent).toEqual([]);
    expect(again.m.crystals - newMeta().crystals).toBe(30000);
  });
});
