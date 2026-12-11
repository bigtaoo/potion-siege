import { beforeEach, describe, expect, it } from 'vitest';
import type { Unsent } from '../sim/iapSave';
import { owns } from '../sim/iapSave';
import type { MetaSave } from '../sim/meta';
import { newMeta } from '../sim/metaSchema';
import { fakePay, type FakePay } from './fakePay';
import { buy, ledgerBusy, resetLedger, sendWaiting, settle, type Sent, type ShopHost } from './ledger';

interface World extends ShopHost {
  m: MetaSave;
  pay: FakePay;
  stored: string[];
  sent: Unsent[];
  answer: Sent;
}

function world(m = newMeta()): World {
  const w: World = {
    m,
    pay: fakePay(),
    stored: [],
    sent: [],
    answer: 'ok',
    save: () => w.m,
    store: () => void w.stored.push(JSON.stringify(w.m)),
    now: () => Date.UTC(2026, 11, 11),
    send(u) {
      if (w.answer === 'ok') w.sent.push(u);
      return Promise.resolve(w.answer);
    },
  };
  return w;
}

const tick = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => resetLedger());

describe('a purchase', () => {
  it('grants, saves, flushes and only then consumes, then sends to our server', async () => {
    const w = world();
    const before = w.m.crystals;
    const r = await buy(w, 'gems_s');
    expect(r).toEqual({ outcome: 'granted', got: { product: 'gems_s', crystals: 2000, shards: 0 } });
    expect(w.m.crystals).toBe(before + 2000);
    expect(w.m.iap.done).toEqual(['o1']);
    expect(w.pay.flushed).toBe(1);
    expect(w.pay.consumed).toEqual(['o1']);
    // the save written before the consume holds the order
    expect(JSON.parse(w.stored[0]).iap.done).toEqual(['o1']);
    await tick();
    expect(w.sent.map((u) => u.id)).toEqual(['o1']);
    expect(w.m.iap.unsent).toEqual([]);
  });

  it('keeps a permanent one owned and never consumes it; a second tap does not reach the host', async () => {
    const w = world();
    expect((await buy(w, 'noads')).outcome).toBe('granted');
    expect(owns(w.m.iap, 'noads')).toBe(true);
    expect(w.pay.consumed).toEqual([]);
    expect((await buy(w, 'noads')).outcome).toBe('owned');
    expect(w.pay.next).toBe(2);
  });

  it('gives the starter kit its crystals and shards', async () => {
    const w = world();
    const s = w.m.cards.shards;
    await buy(w, 'starter');
    expect(w.m.cards.shards).toBe(s + 500);
    expect(owns(w.m.iap, 'starter')).toBe(true);
  });

  it('says cancelled when the sheet closes, and changes nothing', async () => {
    const w = world();
    w.pay.sheet = 'close';
    const c = w.m.crystals;
    expect((await buy(w, 'gems_m')).outcome).toBe('cancelled');
    expect(w.m.crystals).toBe(c);
  });

  it('takes one purchase at a time', async () => {
    const w = world();
    const a = buy(w, 'gems_s');
    expect(ledgerBusy()).toBe(true);
    expect((await buy(w, 'gems_m')).outcome).toBe('busy');
    expect(await settle(w)).toBeNull();
    expect((await a).outcome).toBe('granted');
    expect(ledgerBusy()).toBe(false);
  });

  it('refuses a product that is not ours', async () => {
    expect((await buy(world(), 'gold' as 'gems_s')).outcome).toBe('failed');
  });
});

describe('the settle at launch', () => {
  it('hands out an order paid before the tab closed, once', async () => {
    const w = world();
    w.pay.open.push({ product: 'gems_l', order: 'lost', proof: 'p' });
    const c = w.m.crystals;
    const r = await settle(w);
    expect(r?.granted.map((g) => g.product)).toEqual(['gems_l']);
    expect(w.m.crystals).toBe(c + 30000);
    expect(w.pay.consumed).toEqual(['lost']);
    expect(await settle(w)).toEqual({ granted: [], seen: 0 });
    expect(w.m.crystals).toBe(c + 30000);
  });

  it('consumes an order granted and saved but not consumed, without granting it again', async () => {
    const w = world();
    w.pay.consume = () => Promise.resolve(false);
    await buy(w, 'gems_s');
    const c = w.m.crystals;
    const again = fakePay();
    again.open = [{ product: 'gems_s', order: 'o1', proof: 'p' }];
    w.pay = again;
    const r = await settle(w);
    expect(r?.granted).toEqual([]);
    expect(w.m.crystals).toBe(c);
    expect(again.consumed).toEqual(['o1']);
  });

  it('restores a permanent product a fresh save does not know', async () => {
    const w = world();
    w.pay.open.push({ product: 'noads', order: 'na', proof: 'p' });
    expect((await settle(w))?.granted.map((g) => g.product)).toEqual(['noads']);
    expect(owns(w.m.iap, 'noads')).toBe(true);
    // the same save copy restored from before the grant: owned again, nothing granted twice
    w.m.iap.owned = [];
    expect((await settle(w))?.granted).toEqual([]);
    expect(owns(w.m.iap, 'noads')).toBe(true);
  });

  it('answers null while the host cannot say', async () => {
    const w = world();
    w.pay.down = true;
    expect(await settle(w)).toBeNull();
  });
});

describe('sending to our server', () => {
  it('keeps an order while there is no server, and sends it at a later settle', async () => {
    const w = world();
    w.answer = 'later';
    await buy(w, 'gems_s');
    await tick();
    expect(w.m.iap.unsent.map((u) => u.id)).toEqual(['o1']);
    w.answer = 'ok';
    await settle(w);
    await tick();
    expect(w.m.iap.unsent).toEqual([]);
    expect(w.sent[0]).toMatchObject({ id: 'o1', product: 'gems_s', platform: 'playgama', data: 'proof-gems_s' });
  });

  it('drops an order the server refused for good', async () => {
    const w = world();
    w.answer = 'later';
    await buy(w, 'gems_s');
    w.answer = 'bad';
    expect(await sendWaiting(w)).toBe(1);
    expect(w.m.iap.unsent).toEqual([]);
  });
});
