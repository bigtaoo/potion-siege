// The order of a purchase (S21 §5), the same for a tap and for the settling at launch and on the
// shop's opening: an order granted once only (its id in iap.done), saved and handed to the host's
// store before it is consumed, then sent to our server in the background. A tab closed at any step
// loses nothing: an order paid and not consumed comes back from the host's list and is granted
// then; one granted and not consumed is consumed then; one not sent yet is sent at the next settle.
// One buy or settle at a time.

import type { PayOrder, Payments } from '../platform/types';
import { markGranted, markSent, owns, setOwned, type Unsent } from '../sim/iapSave';
import type { MetaSave } from '../sim/meta';
import { isPermanent, productOf, type ProductId } from './catalog';
import { grant, type Granted } from './grant';

/** How a POST /iap went: acknowledged, refused for good (a bad proof: dropped), or try later. */
export type Sent = 'ok' | 'bad' | 'later';

/** What the ledger needs of the game (shop/gameShop.ts). */
export interface ShopHost {
  save(): MetaSave;
  /** Writes the save into the platform's storage (Game.store). */
  store(): void;
  pay: Payments;
  now(): number;
  /** POST /iap, or 'later' where there is no server to send to. */
  send(u: Unsent): Promise<Sent>;
}

export type BuyOutcome = 'granted' | 'owned' | 'cancelled' | 'busy' | 'failed';

export interface Bought {
  outcome: BuyOutcome;
  got?: Granted;
}

let busy = false;

/** A buy or a settle is under way. */
export const ledgerBusy = (): boolean => busy;

/** For the tests: no buy under way. */
export function resetLedger(): void {
  busy = false;
}

async function alone<T>(none: T, f: () => Promise<T>): Promise<T> {
  if (busy) return none;
  busy = true;
  try {
    return await f();
  } finally {
    busy = false;
  }
}

/** Steps 3-6 for one order: granted when it is new (a permanent one owned already is only
 *  noted), saved and flushed to the host, then consumed if it is a consumable. The grant, or null. */
export async function deliver(h: ShopHost, o: PayOrder): Promise<Granted | null> {
  const p = productOf(o.product);
  if (!p) return null;
  const m = h.save();
  let got: Granted | null = null;
  const owned = isPermanent(p) && owns(m.iap, p.id);
  if (!m.iap.done.includes(o.order)) {
    if (!owned) got = grant(m, p, h.now());
    markGranted(m.iap, { id: o.order, product: p.id, platform: h.pay.host, data: o.proof });
    h.store();
    await h.pay.flush();
  } else if (isPermanent(p) && !owned) {
    // granted on this save before and lost since (an older copy restored): owned again
    setOwned(m.iap, p.id, true);
    h.store();
  }
  if (p.kind === 'consumable') await h.pay.consume(o);
  return got;
}

/** Step 7: the orders not acknowledged yet, oldest first, until one has to wait. */
export async function sendWaiting(h: ShopHost): Promise<number> {
  const m = h.save();
  let n = 0;
  for (const u of [...m.iap.unsent]) {
    const r = await h.send(u);
    if (r === 'later') break;
    markSent(m.iap, u.id);
    n++;
  }
  if (n > 0) h.store();
  return n;
}

/** A tap on a product's price: the host's sheet, then the order delivered. */
export function buy(h: ShopHost, id: ProductId, payload?: string): Promise<Bought> {
  return alone<Bought>({ outcome: 'busy' }, async () => {
    const p = productOf(id);
    if (!p) return { outcome: 'failed' };
    if (isPermanent(p) && owns(h.save().iap, p.id)) return { outcome: 'owned' };
    const o = await h.pay.buy(id, payload);
    if (!o || o.product !== id) {
      // a sheet closed, or a consumable bought before and never consumed (the host refuses a new
      // one): whatever the host holds is delivered now
      await settleOrders(h);
      return { outcome: 'cancelled' };
    }
    const got = await deliver(h, o);
    void sendWaiting(h);
    return { outcome: 'granted', got: got ?? { product: id, crystals: 0, shards: 0 } };
  });
}

async function settleOrders(h: ShopHost): Promise<{ granted: Granted[]; seen: number } | null> {
  const list = await h.pay.orders();
  if (!list) return null;
  const granted: Granted[] = [];
  for (const o of list) {
    const got = await deliver(h, o);
    if (got) granted.push(got);
  }
  return { granted, seen: list.length };
}

/** At launch and on the shop's opening (and Restore on the web): the host's open orders
 *  delivered and the waiting ones sent. What was granted now, or null when busy or the host
 *  could not say. */
export function settle(h: ShopHost): Promise<{ granted: Granted[]; seen: number } | null> {
  return alone(null, async () => {
    const out = await settleOrders(h);
    void sendWaiting(h);
    return out;
  });
}
