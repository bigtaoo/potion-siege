// The save's record of purchases (S21, v5): the permanent products owned, the orders already
// granted (so an order the host hands back again is never granted twice) and the granted orders
// our server has not acknowledged yet. Read with every save, so it is in the main chunk; the
// buying itself is the shop chunk's (src/shop/).

/** Our ids of the permanent products a save can own. */
export const PERMANENT = ['noads', 'starter'] as const;
export type Permanent = (typeof PERMANENT)[number];

/** Granted order ids kept, oldest dropped first. */
export const DONE_MAX = 64;
/** Orders waiting for the server, oldest dropped first (Yandex keeps them until its CSP admits our host). */
export const UNSENT_MAX = 64;
/** The longest order id, product id, host name and proof a save keeps. */
const ID_MAX = 200;
const PROOF_MAX = 4000;

/** A granted order the server has not acknowledged: our product id, the host's order id or
 *  token, the host and what the host handed back (for the server to check). */
export interface Unsent {
  id: string;
  product: string;
  platform: string;
  data: string;
}

export interface IapSave {
  /** Permanent products owned, our ids. */
  owned: Permanent[];
  /** The last DONE_MAX order ids granted. */
  done: string[];
  unsent: Unsent[];
}

export function newIap(): IapSave {
  return { owned: [], done: [], unsent: [] };
}

const str = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;

/** Reads the stored record, dropping anything that does not fit. */
export function parseIap(v: unknown): IapSave {
  const out = newIap();
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  const d = v as Record<string, unknown>;
  const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  out.owned = PERMANENT.filter((p) => list(d.owned).includes(p));
  out.done = [...new Set(list(d.done).filter((x): x is string => str(x, ID_MAX)))].slice(-DONE_MAX);
  for (const u of list(d.unsent).slice(-UNSENT_MAX)) {
    if (!u || typeof u !== 'object') continue;
    const r = u as Record<string, unknown>;
    if (str(r.id, ID_MAX) && str(r.product, ID_MAX) && str(r.platform, ID_MAX) && typeof r.data === 'string' && r.data.length <= PROOF_MAX) {
      out.unsent.push({ id: r.id, product: r.product, platform: r.platform, data: r.data });
    }
  }
  return out;
}

export const owns = (s: IapSave, p: Permanent): boolean => s.owned.includes(p);

/** Owns `p` or not, as a host that knows better says (iOS StoreKit: a refund takes it away). */
export function setOwned(s: IapSave, p: Permanent, on: boolean): void {
  if (on && !owns(s, p)) s.owned = PERMANENT.filter((x) => x === p || s.owned.includes(x));
  if (!on) s.owned = s.owned.filter((x) => x !== p);
}

/** Records `order` as granted, and to be sent (its proof cut to what a save keeps). */
export function markGranted(s: IapSave, order: Unsent): void {
  s.done = [...s.done.filter((x) => x !== order.id), order.id].slice(-DONE_MAX);
  if (order.data.length <= PROOF_MAX) s.unsent = [...s.unsent.filter((u) => u.id !== order.id), order].slice(-UNSENT_MAX);
}

/** The server acknowledged `id`. */
export function markSent(s: IapSave, id: string): void {
  s.unsent = s.unsent.filter((u) => u.id !== id);
}
