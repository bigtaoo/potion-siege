// The players' save copies the collector keeps (POST /s and POST /s/get, server/collector.mjs), so a
// save the portal or the browser lost can come back (src/save/saveCopies.ts). One `<id>.json` per
// device and owner in `<data>/saves`, under the random id the game made for it, replaced only by a
// post with the same secret (kept as its SHA-256 only). A signed-in portal account's copy is also
// found by the account's host and hash: `acct-<host>-<hash>.json` names the copy of the device
// that first wrote for the account (its secret's hash, `tokenHash`), and only that device moves it
// or reads the account's copy through it; any other device reads only its own copy. A request
// proven to come from the account (a CrazyGames token, server/cgToken.mjs) reads it from any
// device and binds it to its own copy. The account names of before (`acct-<hash>.json`, no host,
// naming the copy with the most battles) are bound to the device whose copy they name. A copy is
// dropped KEEP_MONTHS after its last change (public/privacy.html §8). One address may start at most
// NEW_IDS new copies a (UTC) day, so a script cannot mint ids by the thousand for the leaderboards;
// an IPv6 address counts by its /64 (subscriberOf), and the count lives in memory only, under a
// salted hash of that. All copies together stop at
// maxBytes (MAX_BYTES, COLLECTOR_SAVE_BYTES): past it no copy may start or grow ('full'). A write
// that fails throws (the collector answers 503). Synchronous like the rest of the collector.

import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const KEEP_MONTHS = 14;
/** A save is about 3 KB; this leaves room for years of stars and achievements. */
export const MAX_SAVE = 60_000;
/** New copies one address may start a day: many households' devices and browsers, as a carrier's
 *  or a school's players may share one IPv4 address (CGNAT), and still no thousands. */
export const NEW_IDS = 200;
/** All save files together, at most: some 300 000 players' copies. */
export const MAX_BYTES = 1024 ** 3;

const ID = /^[0-9a-f]{24}$/;
const TOKEN = /^[0-9a-f]{32}$/;
// '<host>-<hash>' (pg, cg, gc, ya: src/save/saveVault.ts acctOf), or the bare hash older games send
const ACCT = /^(?:[a-z]{2}-)?[0-9a-f]{16}$/;
/** A CrazyGames token (server/cgToken.mjs MAX_TOKEN) */
const MAX_PROOF = 4096;

/**
 * A posted copy as the vault takes it (`cg`: a CrazyGames token proving the account).
 * @typedef {{ id: string, token: string, acct?: string, cg?: string, save: string }} VaultCopy
 */
/** What POST /s/get takes. @typedef {{ acct: string, key: { id: string, token: string } | null, cg?: string }} VaultRead */
/**
 * A file of the vault as read back: a copy, or an account name (`acct-*.json`, no save; one of before has no tokenHash).
 * @typedef {{ id: string, tokenHash?: string, acct?: string, at: number, runs: number, save?: string }} Stored
 */

/** @param {string} token */
const hash = (token) => createHash('sha256').update(token).digest('hex');

/** What names one subscriber in address `from`: an IPv4 address whole, an IPv6 one by its first 64
 *  bits (one home gets a whole /64 and could walk through it), an IPv4 one mapped into IPv6 as IPv4.
 *  @param {string} from @returns {string} */
export function subscriberOf(from) {
  const ip = from.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, '').replace(/%.*$/, '');
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  /** @type {string[]} */
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return `${groups.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(':')}::/64`;
}

/** The battles a save has played (MetaSave.runs), 0 when it does not say. @param {string} save @returns {number} */
function runsOf(save) {
  const runs = JSON.parse(save).runs;
  return Number.isSafeInteger(runs) && runs >= 0 ? runs : 0;
}

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** @param {Record<string, unknown>} body @returns {{ cg?: string }} */
const proofOf = (body) => (typeof body.cg === 'string' && body.cg.length <= MAX_PROOF ? { cg: body.cg } : {});

/**
 * What the collector takes of a posted copy (src/save/saveVault.ts sends it): its id, secret,
 * account if any (with a CrazyGames token proving it, `cg`) and the save, which must be a JSON
 * object; null when it is not one.
 * @param {unknown} body @returns {VaultCopy | null}
 */
export function cleanSave(body) {
  if (!isObject(body)) return null;
  if (typeof body.id !== 'string' || !ID.test(body.id) || typeof body.token !== 'string' || !TOKEN.test(body.token)) return null;
  if (body.acct !== undefined && (typeof body.acct !== 'string' || !ACCT.test(body.acct))) return null;
  if (typeof body.save !== 'string' || body.save.length > MAX_SAVE) return null;
  try {
    const save = JSON.parse(body.save);
    if (!save || typeof save !== 'object' || Array.isArray(save)) return null;
  } catch {
    return null;
  }
  return { id: body.id, token: body.token, ...(body.acct ? { acct: body.acct, ...proofOf(body) } : {}), save: body.save };
}

/**
 * What POST /s/get takes: the account, and the asking device's copy (id and secret) and
 * CrazyGames token when it has them; null when it is not that.
 * @param {unknown} body @returns {VaultRead | null}
 */
export function cleanRead(body) {
  if (!isObject(body)) return null;
  if (typeof body.acct !== 'string' || !ACCT.test(body.acct)) return null;
  const keyed = typeof body.id === 'string' && ID.test(body.id) && typeof body.token === 'string' && TOKEN.test(body.token);
  const key = keyed ? { id: /** @type {string} */ (body.id), token: /** @type {string} */ (body.token) } : null;
  return { acct: body.acct, key, ...proofOf(body) };
}

export class SaveVault {
  /** @param {string} dir @param {(line: string) => void} [log] @param {number} [maxBytes] */
  constructor(dir, log = console.log, maxBytes = MAX_BYTES) {
    this.dir = dir;
    this.log = log;
    this.maxBytes = maxBytes;
    mkdirSync(dir, { recursive: true });
    /** The bytes of all save files, kept up to date by write() and counted again by prune(). */
    this.bytes = this.count();
    /** New copies started today by each address (salted hash): { day, counts }. @type {{ day: string, counts: Map<string, number> }} */
    this.fresh = { day: '', counts: new Map() };
    this.salt = randomBytes(16).toString('hex');
  }

  /** Counts a new copy from address `from` at `now`: false when its subscriber has started NEW_IDS today. @param {string} from @param {number} now */
  newId(from, now) {
    const day = new Date(now).toISOString().slice(0, 10);
    if (this.fresh.day !== day) this.fresh = { day, counts: new Map() };
    const key = hash(`${this.salt}:${subscriberOf(from)}`);
    const n = this.fresh.counts.get(key) ?? 0;
    if (n >= NEW_IDS) return false;
    this.fresh.counts.set(key, n + 1);
    return true;
  }

  /** Keeps `copy` (cleanSave's) at `now`, sent from address `from`: 'kept', 'refused' when its id
   *  is another device's, 'busy' when it is new and `from` has started NEW_IDS copies today, or
   *  'full' when the saves have no room for it. Its account names it when this device is the one
   *  the account is bound to, when no device is yet, or when `proven` (the request proved the
   *  account: it takes the account over).
   *  @param {VaultCopy} copy @param {number} now @returns {'kept' | 'refused' | 'busy' | 'full'} */
  put(copy, now, from = '', proven = false) {
    const path = join(this.dir, `${copy.id}.json`);
    const was = this.read(path);
    const tokenHash = hash(copy.token);
    if (was && was.tokenHash !== tokenHash) return 'refused';
    const runs = runsOf(copy.save);
    const doc = JSON.stringify({ id: copy.id, tokenHash, ...(copy.acct ? { acct: copy.acct } : {}), at: now, runs, save: copy.save });
    // a copy may always shrink; it may start or grow only while there is room (an index is ~100 bytes)
    const grows = Buffer.byteLength(doc) - (was ? this.sizeOf(path) : 0);
    if (grows > 0 && this.bytes + grows + 200 > this.maxBytes) return 'full';
    if (!was && !this.newId(from, now)) return 'busy';
    this.write(path, doc);
    if (copy.acct) {
      const named = this.named(copy.acct);
      const binds = !named || proven || this.binderOf(named) === tokenHash;
      if (binds) this.write(join(this.dir, `acct-${copy.acct}.json`), { id: copy.id, tokenHash, runs, at: now });
    }
    return 'kept';
  }

  /** What names the account's copy: its own name, else (for '<host>-<hash>') the bare hash's of before. @param {string} acct */
  named(acct) {
    const own = this.read(join(this.dir, `acct-${acct}.json`));
    const bare = acct.slice(acct.indexOf('-') + 1);
    return own ?? (bare !== acct ? this.read(join(this.dir, `acct-${bare}.json`)) : null);
  }

  /** The secret's hash of the device an account name is bound to: its own, or (a name of before)
   *  that of the copy it names. @param {Stored} named @returns {string | null} */
  binderOf(named) {
    return typeof named.tokenHash === 'string' ? named.tokenHash : (this.read(join(this.dir, `${named.id}.json`))?.tokenHash ?? null);
  }

  /** The account's copy, as the game takes it, for the device whose copy `key` is ({ id, token })
   *  when the account is bound to it, or for any device when `proven`; else null.
   *  @param {string} acct @param {{ id: string, token: string } | null} key @returns {{ at: number, save: string } | null} */
  get(acct, key, proven = false) {
    const named = this.named(acct);
    if (!named || !(proven || (key && this.binderOf(named) === hash(key.token)))) return null;
    const doc = this.read(join(this.dir, `${named.id}.json`));
    return doc && typeof doc.save === 'string' ? { at: doc.at, save: doc.save } : null;
  }

  /**
   * The copy `id`, as the game takes it, when `token` is its secret, else null (none, or another device's).
   * @param {string} id @param {string} token @returns {{ at: number, save: string } | null}
   */
  copyOf(id, token) {
    if (!ID.test(id)) return null;
    const doc = this.read(join(this.dir, `${id}.json`));
    return doc && doc.tokenHash === hash(token) && typeof doc.save === 'string' ? { at: doc.at, save: doc.save } : null;
  }

  /** The save of the copy `id` when `token` is its secret, else null (none, or another device's). @param {string} id @param {string} token */
  saveOf(id, token) {
    return this.copyOf(id, token)?.save ?? null;
  }

  /** The save of the copy `id` as the server holds it, for the server's own use (a proof's re-post), never handed out. @param {string} id */
  heldOf(id) {
    const doc = ID.test(id) ? this.read(join(this.dir, `${id}.json`)) : null;
    return doc && typeof doc.save === 'string' ? doc.save : null;
  }

  /** When the copy `id` was last written, or null when there is none (social records go with it). @param {string} id */
  heldAt(id) {
    try {
      return ID.test(id) ? statSync(join(this.dir, `${id}.json`)).mtimeMs : null;
    } catch {
      return null;
    }
  }

  /** The bytes of all save files on disk. */
  count() {
    let n = 0;
    for (const f of readdirSync(this.dir)) if (f.endsWith('.json')) n += this.sizeOf(join(this.dir, f));
    return n;
  }

  /** @param {string} path */
  sizeOf(path) {
    try {
      return statSync(path).size;
    } catch {
      return 0;
    }
  }

  /** Drops the copies and account names not written for KEEP_MONTHS; how many went. @param {number} now */
  prune(now) {
    const cutoff = new Date(now);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - KEEP_MONTHS);
    let n = 0;
    for (const f of readdirSync(this.dir)) {
      if (!f.endsWith('.json')) continue;
      try {
        if (statSync(join(this.dir, f)).mtimeMs >= cutoff.getTime()) continue;
        unlinkSync(join(this.dir, f));
        n++;
      } catch {
        // gone since the listing
      }
    }
    if (n) this.log(`collector: deleted ${n} save file(s) older than ${KEEP_MONTHS} months`);
    this.bytes = this.count();
    return n;
  }

  /** @param {string} path @returns {Stored | null} */
  read(path) {
    try {
      return JSON.parse(String(readFileSync(path)));
    } catch {
      return null;
    }
  }

  /** Written aside and renamed, so a reader never sees half a file; `doc` is an object or its JSON. @param {string} path @param {Stored | string} doc */
  write(path, doc) {
    const text = typeof doc === 'string' ? doc : JSON.stringify(doc);
    const was = this.sizeOf(path);
    writeFileSync(`${path}.tmp`, text);
    renameSync(`${path}.tmp`, path);
    this.bytes += Buffer.byteLength(text) - was;
  }
}
