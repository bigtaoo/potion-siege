// What both web hosts' adapters share: a host call that never throws, bounded where a sheet is not
// up, and the fields of the host's records read without trusting their shape.

/** The host's catalog and purchase list are given up after this; the purchase sheet never is. */
export const LIST_MS = 8000;

/** `fn()`'s value, or undefined when it throws or rejects; after `ms` (if given) undefined too. */
export async function call(fn: () => unknown, ms?: number): Promise<unknown> {
  const run = (async () => {
    try {
      return await fn();
    } catch {
      return undefined;
    }
  })();
  if (ms === undefined) return run;
  return Promise.race([run, new Promise((r) => setTimeout(() => r(undefined), ms))]);
}

/** Whether `fn()` resolved (to anything) within `ms`. */
export async function done(fn: () => unknown, ms: number): Promise<boolean> {
  const ok = Symbol('ok');
  return (await call(async () => {
    await fn();
    return ok;
  }, ms)) === ok;
}

export type Rec = Record<string, unknown>;

export const rec = (v: unknown): Rec | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : null);

/** The first of `keys` in `r` that holds a string (or a number, written as one). */
export function field(r: Rec, ...keys: string[]): string | null {
  for (const k of keys) {
    const v = r[k];
    if (typeof v === 'string' && v) return v;
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return null;
}

/** A short stable id for a record with no order id of its own (FNV-1a of its JSON). */
export function hashOf(v: unknown): string {
  const s = JSON.stringify(v) ?? '';
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return `h${h.toString(16)}`;
}

/** The price as the host writes it, else its value and currency. */
export function priceOf(r: Rec): string | null {
  const shown = field(r, 'price');
  if (shown) return shown;
  const value = field(r, 'priceValue');
  const cur = field(r, 'priceCurrencyCode');
  return value ? (cur ? `${value} ${cur}` : value) : null;
}
