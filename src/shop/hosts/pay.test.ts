import { describe, expect, it } from 'vitest';
import { playgamaPay } from './playgamaPay';
import { yandexPay } from './yandexPay';
import { hashOf } from './call';

describe("Playgama's payments", () => {
  it('is none where Bridge has no purchase', () => {
    expect(playgamaPay(null, () => {})).toBeNull();
    expect(playgamaPay({}, () => {})).toBeNull();
  });

  it('reads the catalog, a purchase and the list; consumes by product id', async () => {
    const consumed: string[] = [];
    let flushed = 0;
    const p = playgamaPay(
      {
        purchase: (id: string) => Promise.resolve({ id, orderId: 'A1' }),
        consumePurchase: (id: string) => void consumed.push(id),
        getCatalog: () =>
          Promise.resolve([{ id: 'gems_s', price: '0.99 USD' }, { id: 'other', price: '1' }, { id: 'noads', priceValue: 3.99, priceCurrencyCode: 'USD' }]),
        getPurchases: () => Promise.resolve([{ id: 'noads', purchaseToken: 'T' }, { id: 'gems_s' }, 'junk']),
      },
      () => void flushed++,
    )!;
    expect(p.host).toBe('playgama');
    expect(await p.catalog()).toEqual([{ id: 'gems_s', price: '0.99 USD' }, { id: 'noads', price: '3.99 USD' }]);
    expect(await p.buy('gems_s')).toEqual({ product: 'gems_s', order: 'A1', proof: JSON.stringify({ id: 'gems_s', orderId: 'A1' }) });
    const list = await p.orders();
    expect(list?.map((o) => o.order)).toEqual(['T', hashOf({ id: 'gems_s' })]);
    expect(await p.consume(list![1])).toBe(true);
    expect(consumed).toEqual(['gems_s']);
    await p.flush();
    expect(flushed).toBe(1);
  });

  it('answers null or [] when Bridge throws, rejects or the sheet is closed', async () => {
    const p = playgamaPay(
      { purchase: () => Promise.reject(new Error('closed')), getCatalog: () => { throw new Error('x'); }, getPurchases: () => Promise.reject(new Error('x')) },
      () => {},
    )!;
    expect(await p.buy('gems_s')).toBeNull();
    expect(await p.catalog()).toEqual([]);
    expect(await p.orders()).toBeNull();
    expect(await p.consume({ product: 'gems_s', order: 'x', proof: '' })).toBe(true);
  });
});

describe("Yandex's payments", () => {
  it('reads signed purchases, the list with its signature, and consumes by token', async () => {
    const consumed: string[] = [];
    const list = Object.assign([{ productID: 'gems_m', purchaseToken: 'tk2' }, { productID: 'nope', purchaseToken: 'x' }], { signature: 'SIG' });
    const p = yandexPay(
      {
        purchase: (o: { id: string; developerPayload?: string }) =>
          Promise.resolve({ purchaseData: {}, productID: o.id, purchaseToken: 'tk1', signature: `s-${o.developerPayload ?? ''}` }),
        consumePurchase: (t: string) => Promise.resolve(void consumed.push(t)),
        getCatalog: () => Promise.resolve([{ id: 'gems_m', price: '399 YAN' }]),
        getPurchases: () => Promise.resolve(list),
      },
      () => {},
    )!;
    expect(p.host).toBe('yandex');
    expect(await p.catalog()).toEqual([{ id: 'gems_m', price: '399 YAN' }]);
    expect(await p.buy('gems_s', 'pl')).toEqual({ product: 'gems_s', order: 'tk1', proof: 's-pl' });
    expect(await p.orders()).toEqual([{ product: 'gems_m', order: 'tk2', proof: 'SIG' }]);
    await p.consume({ product: 'gems_m', order: 'tk2', proof: '' });
    expect(consumed).toEqual(['tk2']);
  });

  it('is none without purchase, and null on a broken list', async () => {
    expect(yandexPay(undefined, () => {})).toBeNull();
    const p = yandexPay({ purchase: () => null, getPurchases: () => 'x' }, () => {})!;
    expect(await p.buy('gems_s')).toBeNull();
    expect(await p.orders()).toBeNull();
    expect(await p.catalog()).toEqual([]);
  });
});
