// POST /iap (S21, ref/design/s21-web-iap.md §8): a web purchase the game has already handed out,
// sent with its host's proof for the server's ledger. The game grants first and asks after, so a
// check that fails takes nothing back: it is logged and the copy is marked, and a marked copy's
// scores stay off the leaderboards (collector.mjs boardPost answers 422).
//
// The body names the save copy (id and secret, as POST /l does), the host, our product, the
// host's order id and its proof:
//
//   playgama  the purchase as Bridge gave it (JSON), checked at Playgama's verify endpoint; its
//             order id is the one the check answers (or the checked purchase holds), never the
//             post's own `order`, so one purchase sent with made-up order ids still counts once
//   yandex    the signed purchase, `signature.base64(JSON)`, checked with YANDEX_IAP_KEY (HMAC-SHA256);
//             without the key it is kept unchecked
//   ios       kept unchecked (StoreKit's own receipt check is the App Store's)
//
// An order counts once: the same copy sending it again hears 200, another copy hears 422 and is
// marked. Answers: 200 kept or seen, 400 not a purchase, 404 no such copy (the game tries later),
// 422 refused, 503 the host's check did not answer (the game tries later).
// Records live in <dir>/iap: <copy id>.json (its orders, the mark) and orders.json (order → copy),
// both in the nightly state snapshot (backup.mjs STATE_DIRS). A copy's record goes with its save
// copy (public/privacy.html §6): prune() drops it once the copy is gone, which is 14 months after
// the copy last changed (saveVault.mjs KEEP_MONTHS) or when the player asks for their data to go.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const PRODUCTS = ['noads', 'starter', 'gems_s', 'gems_m', 'gems_l', 'pass'];
export const HOSTS = ['playgama', 'yandex', 'ios'];
export const PLAYGAMA_VERIFY = 'https://playgama.com/api/bridge/v1/verify';
/** A host's check, at most. */
export const CHECK_MS = 5000;
/** Orders kept for one copy; past it a copy's new orders are refused (429). */
export const MAX_ORDERS = 500;
/** A proof's length, at most. */
export const MAX_PROOF = 16 * 1024;

const ID = /^[0-9a-f]{24}$/;
const ORDER = /^[\x21-\x7e]{1,200}$/;
/** A save copy's secret (leaderboard.mjs TOKEN). */
const TOKEN = /^[0-9a-f]{32}$/;

/** @typedef {{ id: string, token: string, platform: string, product: string, order: string, data: string }} IapPost */
/** @typedef {'ok' | 'unchecked' | 'bad' | 'later'} Check */
/** @typedef {{ o: string, p: string, h: string, at: number, c: Check }} Order */
/** @typedef {{ orders: Order[], marked?: number, why?: string }} CopyRecord */
/** @typedef {(url: string, init: { method: 'POST', headers: Record<string, string>, body: string, signal: AbortSignal }) =>
 *  Promise<{ ok: boolean, status: number, json(): Promise<unknown> }>} Fetch */

/** The post, or null when it is not one. @param {unknown} body @returns {IapPost | null} */
export function cleanIap(body) {
  if (!body || typeof body !== 'object') return null;
  const b = /** @type {Record<string, unknown>} */ (body);
  const { id, token, platform, product, order, data } = b;
  if (typeof id !== 'string' || !ID.test(id) || typeof token !== 'string' || !TOKEN.test(token)) return null;
  if (typeof platform !== 'string' || !HOSTS.includes(platform) || typeof product !== 'string' || !PRODUCTS.includes(product)) return null;
  if (typeof order !== 'string' || !ORDER.test(order) || typeof data !== 'string' || data.length > MAX_PROOF) return null;
  return { id, token, platform, product, order, data };
}

/** A record's field, under any of its names. @param {unknown} r @param {string[]} names @returns {string | null} */
function fieldOf(r, ...names) {
  if (!r || typeof r !== 'object') return null;
  for (const n of names) {
    const v = /** @type {Record<string, unknown>} */ (r)[n];
    if (typeof v === 'string' || typeof v === 'number') return String(v);
  }
  return null;
}

/** Base64 or base64url, unpadded, as bytes. @param {string} s */
const bytesOf = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

/**
 * A Yandex signed purchase checked: the signature is HMAC-SHA256 of the part after the dot with
 * the game's key, and the signed data (one purchase, or a list from getPurchases) holds this
 * order's token for this product.
 * @param {string} data @param {string} key @param {string} product @param {string} order @returns {Check}
 */
export function yandexCheck(data, key, product, order) {
  const dot = data.indexOf('.');
  if (dot < 1) return 'bad';
  const sig = bytesOf(data.slice(0, dot));
  const body = data.slice(dot + 1);
  const want = createHmac('sha256', key).update(body).digest();
  if (sig.length !== want.length || !timingSafeEqual(sig, want)) return 'bad';
  let doc = null;
  try {
    doc = JSON.parse(bytesOf(body).toString('utf8'));
  } catch {
    return 'bad';
  }
  const inner = doc && typeof doc === 'object' && 'data' in doc ? doc.data : doc;
  const list = Array.isArray(inner) ? inner : [inner];
  const productOf = (/** @type {any} */ p) => fieldOf(p, 'productID', 'productId') ?? fieldOf(p?.product, 'id');
  return list.some((p) => fieldOf(p, 'token', 'purchaseToken') === order && productOf(p) === product) ? 'ok' : 'bad';
}

/** A value as JSON with every object's keys sorted: the same purchase gives the same text however its keys were ordered.
 *  @param {unknown} v @returns {string} */
function sorted(v) {
  if (Array.isArray(v)) return `[${v.map(sorted).join(',')}]`;
  if (!v || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  const o = /** @type {Record<string, unknown>} */ (v);
  return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${sorted(o[k])}`).join(',')}}`;
}

/** A checked purchase's order id: the one Playgama's answer names, else the purchase's own, else a
 *  hash of the purchase. @param {unknown} doc the answer @param {unknown} purchase @returns {string} */
export function playgamaOrder(doc, purchase) {
  const named = fieldOf(doc, 'orderId') ?? fieldOf(/** @type {any} */ (doc)?.data, 'orderId') ?? fieldOf(purchase, 'orderId');
  if (named !== null && ORDER.test(named)) return named;
  return `sha256:${createHash('sha256').update(sorted(purchase)).digest('hex')}`;
}

/**
 * A Playgama purchase checked at its verify endpoint: success, and the product it names (when it
 * names one) ours. No answer or a server error is `later`.
 * @param {string} data @param {string} product @param {Fetch} fetcher @returns {Promise<Check>}
 */
export async function playgamaCheck(data, product, fetcher) {
  return (await playgamaVerify(data, product, fetcher)).c;
}

/**
 * playgamaCheck, with the purchase's order id when it checked out (playgamaOrder).
 * @param {string} data @param {string} product @param {Fetch} fetcher @returns {Promise<{ c: Check, order?: string }>}
 */
export async function playgamaVerify(data, product, fetcher) {
  let purchase;
  try {
    purchase = JSON.parse(data);
  } catch {
    return { c: 'bad' };
  }
  try {
    const res = await fetcher(PLAYGAMA_VERIFY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform: 'playgama', type: 'purchase', data: purchase }),
      signal: AbortSignal.timeout(CHECK_MS),
    });
    if (res.status >= 500 || res.status === 429) return { c: 'later' };
    if (!res.ok) return { c: 'bad' };
    const doc = /** @type {Record<string, unknown> | null} */ (await res.json());
    if (!doc || doc.success !== true) return { c: 'bad' };
    const named = fieldOf(doc, 'productId', 'productID', 'id') ?? fieldOf(doc.data, 'productId', 'productID', 'id');
    return named === null || named === product ? { c: 'ok', order: playgamaOrder(doc, purchase) } : { c: 'bad' };
  } catch {
    return { c: 'later' };
  }
}

export class IapLedger {
  /**
   * @param {string} dir @param {{ copyOf(id: string, token: string): unknown, heldAt(id: string): number | null }} vault
   * @param {{ log?: (line: string) => void, yandexKey?: string, fetch?: Fetch, now?: () => number }} [opts]
   */
  constructor(dir, vault, { log = console.log, yandexKey = process.env.YANDEX_IAP_KEY ?? '', fetch: fetcher = globalThis.fetch, now = Date.now } = {}) {
    this.dir = dir;
    this.vault = vault;
    this.log = log;
    this.yandexKey = yandexKey;
    this.fetch = /** @type {Fetch} */ (fetcher);
    this.now = now;
    mkdirSync(dir, { recursive: true });
    /** @type {Record<string, string>} host:order → copy id */
    this.orders = this.read('orders.json') ?? {};
    /** Orders being checked now, with the copy each is for: a second post of one waits. @type {Map<string, string>} */
    this.busy = new Map();
  }

  /** @param {string} name @returns {any} */
  read(name) {
    try {
      return JSON.parse(String(readFileSync(join(this.dir, name))));
    } catch {
      return null;
    }
  }

  /** Written aside and renamed, so a reader never sees half a file. @param {string} name @param {unknown} doc */
  write(name, doc) {
    const path = join(this.dir, name);
    writeFileSync(`${path}.tmp`, JSON.stringify(doc));
    renameSync(`${path}.tmp`, path);
  }

  /** The copy's record. @param {string} id @returns {CopyRecord} */
  recordOf(id) {
    const r = ID.test(id) ? this.read(`${id}.json`) : null;
    return r && Array.isArray(r.orders) ? r : { orders: [] };
  }

  /** Whether the copy `id` is marked (a purchase that did not check out): its scores stay off the boards. @param {string} id */
  marked(id) {
    return ID.test(id) && typeof this.recordOf(id).marked === 'number';
  }

  /** @param {string} id @param {string} why */
  mark(id, why) {
    const r = this.recordOf(id);
    if (typeof r.marked !== 'number') this.write(`${id}.json`, { ...r, marked: this.now(), why });
    this.log(`iap: copy ${id} marked: ${why}`);
  }

  /** The check and the order it is for: on Playgama the checked purchase's (playgamaOrder), else the post's.
   *  @param {IapPost} post @returns {Promise<{ c: Check, order: string }>} */
  async check(post) {
    if (post.platform === 'playgama') {
      const v = await playgamaVerify(post.data, post.product, this.fetch);
      return { c: v.c, order: v.order ?? post.order };
    }
    if (post.platform === 'yandex' && this.yandexKey) return { c: yandexCheck(post.data, this.yandexKey, post.product, post.order), order: post.order };
    return { c: 'unchecked', order: post.order };
  }

  /** Whether the order `key` is another copy's: then the post's copy is marked. @param {IapPost} post @param {string} key */
  owned(post, key) {
    const owner = this.orders[key];
    if (!owner || owner === post.id) return false;
    this.mark(post.id, `order ${key} is copy ${owner}'s`);
    return true;
  }

  /** Drops the records of copies the vault no longer holds, with their orders; how many went. Run
   *  after the vault's own prune, so a record goes in the same hour as its copy. */
  prune() {
    const gone = new Set();
    for (const f of readdirSync(this.dir)) {
      const id = f.endsWith('.json') ? f.slice(0, -5) : '';
      if (!ID.test(id) || this.vault.heldAt(id) !== null || [...this.busy.values()].includes(id)) continue;
      try {
        unlinkSync(join(this.dir, f));
      } catch {
        // gone since the listing
      }
      gone.add(id);
    }
    // an order whose copy is gone (also one left by a crash between the two writes)
    const kept = Object.fromEntries(Object.entries(this.orders).filter(([, id]) => !gone.has(id) && this.vault.heldAt(id) !== null));
    if (Object.keys(kept).length !== Object.keys(this.orders).length) {
      this.orders = kept;
      this.write('orders.json', kept);
    }
    if (gone.size) this.log(`collector: dropped ${gone.size} purchase record(s) of deleted save copies`);
    return gone.size;
  }

  /** POST /iap. @param {string} text @returns {Promise<{ status: number }>} */
  async answer(text) {
    let post = null;
    try {
      post = cleanIap(JSON.parse(text));
    } catch {
      // not JSON
    }
    if (!post) return { status: 400 };
    if (!this.vault.copyOf(post.id, post.token)) return { status: 404 };
    const said = `${post.platform}:${post.order}`;
    if (this.orders[said] === post.id) return { status: 200 };
    // a Playgama post's own order id is only a name for the busy guard: its order is the checked one
    if (post.platform !== 'playgama' && this.owned(post, said)) return { status: 422 };
    if (this.busy.has(said)) return { status: 503 };
    if (this.recordOf(post.id).orders.length >= MAX_ORDERS) return { status: 429 };
    this.busy.set(said, post.id);
    try {
      const { c, order } = await this.check(post);
      if (c === 'later') return { status: 503 };
      const key = `${post.platform}:${order}`;
      if (this.orders[key] === post.id) return { status: 200 };
      if (this.owned(post, key)) return { status: 422 };
      const r = this.recordOf(post.id);
      this.write(`${post.id}.json`, { ...r, orders: [...r.orders, { o: order, p: post.product, h: post.platform, at: this.now(), c }] });
      this.orders[key] = post.id;
      this.write('orders.json', this.orders);
      if (c !== 'bad') return { status: 200 };
      this.mark(post.id, `${post.platform} ${post.product} ${order} did not check out`);
      return { status: 422 };
    } finally {
      this.busy.delete(said);
    }
  }
}
