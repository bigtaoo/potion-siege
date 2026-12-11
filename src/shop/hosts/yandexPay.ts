// Yandex Games' payments (ysdk.getPayments({signed: true})) as our Payments: purchase({id}) hands
// back {productID, purchaseToken, signature}, getPurchases() an array with the signature of all
// of them on it, consumePurchase(token) by token. The signature is the proof: our server checks it
// with the game's secret key (server/iap.mjs).

import type { PayItem, PayOrder, Payments } from '../../platform/types';
import { PRODUCTS } from '../catalog';
import { call, done, field, LIST_MS, priceOf, rec } from './call';

interface YaPayments {
  purchase?: (opts: { id: string; developerPayload?: string }) => unknown;
  consumePurchase?: (token: string) => unknown;
  getCatalog?: () => unknown;
  getPurchases?: () => unknown;
}

const ours = new Set<string>(PRODUCTS.map((p) => p.id));

function orderOf(v: unknown, signature: string | null): PayOrder | null {
  const r = rec(v);
  const id = r && field(r, 'productID', 'productId', 'id');
  const token = r && field(r, 'purchaseToken');
  if (!r || !id || !token || !ours.has(id)) return null;
  return { product: id, order: token, proof: field(r, 'signature') ?? signature ?? '' };
}

/** Our Payments over the signed payments object (null where Yandex gave none); `flush` writes the save to Yandex. */
export function yandexPay(api: unknown, flush: () => unknown): Payments | null {
  const p = rec(api) as YaPayments | null;
  if (!p || typeof p.purchase !== 'function') return null;
  return {
    host: 'yandex',
    async catalog(): Promise<PayItem[]> {
      const list = await call(() => p.getCatalog?.(), LIST_MS);
      if (!Array.isArray(list)) return [];
      return list.flatMap((x): PayItem[] => {
        const r = rec(x);
        const id = r && field(r, 'id');
        const price = r && priceOf(r);
        return id && price && ours.has(id) ? [{ id, price }] : [];
      });
    },
    async buy(id: string, payload?: string): Promise<PayOrder | null> {
      return orderOf(await call(() => p.purchase?.({ id, ...(payload ? { developerPayload: payload } : {}) })), null);
    },
    async orders(): Promise<PayOrder[] | null> {
      const list = await call(() => p.getPurchases?.(), LIST_MS);
      if (!Array.isArray(list)) return null;
      const sig = field(list as unknown as Record<string, unknown>, 'signature');
      return list.flatMap((x) => {
        const o = orderOf(x, sig);
        return o ? [o] : [];
      });
    },
    consume(o: PayOrder): Promise<boolean> {
      return done(() => p.consumePurchase?.(o.order), LIST_MS);
    },
    async flush(): Promise<void> {
      await call(flush, LIST_MS);
    },
  };
}
