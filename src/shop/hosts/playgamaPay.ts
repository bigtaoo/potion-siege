// Playgama Bridge's payments (bridge.payments, docs: get_bridge_sdk_docs "payments") as our
// Payments: purchase(id) and consumePurchase(id) by product id, getCatalog() and getPurchases().
// The order id is whatever the portal underneath hands back (orderId, a token), else a hash of
// the record; the record itself goes to our server, which asks Playgama's /verify.

import type { PayItem, PayOrder, Payments } from '../../platform/types';
import { PRODUCTS } from '../catalog';
import { call, done, field, hashOf, LIST_MS, priceOf, rec, type Rec } from './call';

interface BridgePayments {
  purchase?: (id: string, opts?: unknown) => unknown;
  consumePurchase?: (id: string) => unknown;
  getCatalog?: () => unknown;
  getPurchases?: () => unknown;
}

const ours = new Set<string>(PRODUCTS.map((p) => p.id));

function orderOf(r: Rec, product: string): PayOrder | null {
  const id = field(r, 'id', 'productId', 'productID') ?? product;
  if (!ours.has(id)) return null;
  const order = field(r, 'orderId', 'purchaseToken', 'token', 'transactionId') ?? hashOf(r);
  return { product: id, order, proof: JSON.stringify(r) };
}

/** Our Payments over Bridge's `api` (null where Bridge has none); `flush` sends the save to Bridge. */
export function playgamaPay(api: unknown, flush: () => unknown): Payments | null {
  const p = rec(api) as BridgePayments | null;
  if (!p || typeof p.purchase !== 'function') return null;
  return {
    host: 'playgama',
    async catalog(): Promise<PayItem[]> {
      const list = await call(() => p.getCatalog?.(), LIST_MS);
      if (!Array.isArray(list)) return [];
      return list.flatMap((x): PayItem[] => {
        const r = rec(x);
        const id = r && field(r, 'id', 'productId');
        const price = r && priceOf(r);
        return id && price && ours.has(id) ? [{ id, price }] : [];
      });
    },
    async buy(id: string): Promise<PayOrder | null> {
      const r = rec(await call(() => p.purchase?.(id)));
      return r ? orderOf(r, id) : null;
    },
    async orders(): Promise<PayOrder[] | null> {
      const list = await call(() => p.getPurchases?.(), LIST_MS);
      if (!Array.isArray(list)) return null;
      return list.flatMap((x) => {
        const r = rec(x);
        const o = r && orderOf(r, '');
        return o ? [o] : [];
      });
    },
    consume(o: PayOrder): Promise<boolean> {
      // Bridge consumes by product id (one unconsumed purchase of a product at a time)
      return done(() => p.consumePurchase?.(o.product), LIST_MS);
    },
    async flush(): Promise<void> {
      await call(flush, LIST_MS);
    },
  };
}
