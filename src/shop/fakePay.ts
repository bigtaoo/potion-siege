// A host's payments for the tests (and nothing else): a catalog, a purchase sheet that pays, is
// closed or breaks, the host's list of open orders, and every call it was given.

import type { PayItem, PayOrder, Payments } from '../platform/types';

export interface FakePay extends Payments {
  items: PayItem[];
  /** What the next sheet does: pay, close, or answer null as a host refusing a second consumable. */
  sheet: 'pay' | 'close';
  /** Orders paid and not consumed, and the permanent ones (the host's list). */
  open: PayOrder[];
  consumed: string[];
  flushed: number;
  /** null: the host cannot say (orders() answers null). */
  down: boolean;
  next: number;
}

export function fakePay(host = 'playgama'): FakePay {
  const f: FakePay = {
    host,
    items: [],
    sheet: 'pay',
    open: [],
    consumed: [],
    flushed: 0,
    down: false,
    next: 1,
    catalog: () => Promise.resolve(f.items),
    buy(id) {
      if (f.sheet === 'close') return Promise.resolve(null);
      const o = { product: id, order: `o${f.next++}`, proof: `proof-${id}` };
      f.open.push(o);
      return Promise.resolve(o);
    },
    orders: () => Promise.resolve(f.down ? null : [...f.open]),
    consume(o) {
      f.consumed.push(o.order);
      f.open = f.open.filter((x) => x.order !== o.order);
      return Promise.resolve(true);
    },
    flush() {
      f.flushed++;
      return Promise.resolve();
    },
  };
  return f;
}
