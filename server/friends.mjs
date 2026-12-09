// POST /f: friend codes and friend lists (records in socialStore.mjs). A body names the save copy
// (id and secret, as POST /l does) and an op:
//
//   me      the player's code and name, made now if they had none (the panel's "get my code")
//   list    the friends, best endless first, and the player's own code and name (null: none yet)
//   add     {code}: both players become friends at once (the code was handed out on purpose)
//   remove  {tag}: unlinked on both sides
//   block   {tag}: removed, and never added back by any code of theirs
//   reset   a new code; the old one stops working, friends stay
//   rename  a new generated name, once a day
//
// A friend is named to the other by the board tag of their id (leaderboard.mjs tagOf), never by
// the id; a row holds the generated name, the endless best and stars of the copy the server holds,
// and the day it was last written. Codes are guessed against two budgets: ADDS a day per copy
// (misses count) and MISSES a day per subscriber address (saveVault.mjs subscriberOf).

import { createHash, randomBytes } from 'node:crypto';
import { scoresOf, tagOf, utcDay } from './leaderboard.mjs';
import { subscriberOf } from './saveVault.mjs';
import { cleanCode, MAX_BLOCKED, MAX_FRIENDS, newName, SocialStore } from './socialStore.mjs';

/** Codes a copy may look up a day, the misses among them. */
export const ADDS = 20;
/** Missed codes an address may try a day before its adds stop for the day. */
export const MISSES = 50;
/** New codes a day. */
export const RESETS = 3;
/** New names a day. */
export const RENAMES = 1;
/** How long a friend's row is read from the cache before the save copy is read again. */
export const ROW_MS = 60_000;
/** A /f body, at most. */
export const MAX_FRIEND_POST = 1024;

const ID = /^[0-9a-f]{24}$/;
const TOKEN = /^[0-9a-f]{32}$/;
const OPS = ['me', 'list', 'add', 'remove', 'block', 'reset', 'rename'];

/** @typedef {import('./socialStore.mjs').Person} Person */
/** @typedef {{ tag: string, name: number[], endless: number, stars: number, day: string | null, fresh?: true }} Row */
/** @typedef {{ status: number, doc?: unknown }} Answer */

/** What the route takes of a body: the op, the copy and the op's own field, or null.
 *  @param {unknown} body @returns {{ op: string, id: string, token: string, code?: string, tag?: string } | null} */
export function cleanAsk(body) {
  const b = /** @type {Record<string, unknown> | null} */ (body);
  if (!b || typeof b !== 'object' || typeof b.op !== 'string' || !OPS.includes(b.op)) return null;
  if (typeof b.id !== 'string' || !ID.test(b.id) || typeof b.token !== 'string' || !TOKEN.test(b.token)) return null;
  const ask = { op: b.op, id: b.id, token: b.token };
  if (b.op === 'add') return typeof b.code === 'string' && b.code.length <= 20 ? { ...ask, code: b.code } : null;
  if (b.op === 'remove' || b.op === 'block') return typeof b.tag === 'string' && /^[0-9A-F]{6}$/.test(b.tag) ? { ...ask, tag: b.tag } : null;
  return ask;
}

/** The friend of `p` whose tag is `tag`, or null. @param {Person} p @param {string} tag */
export const friendByTag = (p, tag) => p.friends.find((f) => tagOf(f.id) === tag)?.id ?? null;

export class Friends {
  /**
   * @param {{ store: SocialStore, vault: { copyOf: (id: string, token: string) => unknown, heldOf: (id: string) => string | null,
   *   heldAt: (id: string) => number | null }, now?: () => number }} deps
   */
  constructor({ store, vault, now = Date.now }) {
    this.store = store;
    this.vault = vault;
    this.now = now;
    /** Each address's missed codes today (salted hash of its subscriber). @type {{ day: string, counts: Map<string, number> }} */
    this.misses = { day: '', counts: new Map() };
    this.salt = randomBytes(16).toString('hex');
    /** @type {Map<string, { at: number, row: Omit<Row, 'name' | 'fresh'> }>} */
    this.rows = new Map();
  }

  /** POST /f. @param {string} text @param {string} ip @returns {Answer} */
  answer(text, ip) {
    let ask = null;
    try {
      ask = cleanAsk(JSON.parse(text));
    } catch {
      // not JSON
    }
    if (!ask) return { status: 400 };
    if (!this.vault.copyOf(ask.id, ask.token)) return { status: 404 };
    const now = this.now();
    if (ask.op === 'list') {
      const p = this.store.get(ask.id);
      return { status: 200, doc: p ? this.listOf(p, now) : { me: null, friends: [] } };
    }
    const p = this.store.open(ask.id, now);
    switch (ask.op) {
      case 'add':
        return this.add(p, /** @type {string} */ (ask.code), ip, now);
      case 'remove':
      case 'block':
        return this.cut(p, /** @type {string} */ (ask.tag), ask.op === 'block', now);
      case 'reset':
        if (!this.store.spend(p, 'reset', RESETS, now)) return this.busy(p, now);
        this.store.newCode(p);
        break;
      case 'rename':
        if (!this.store.spend(p, 'rename', RENAMES, now)) return this.busy(p, now);
        p.name = newName();
        break;
      default:
      // 'me': the record is made (open) and listed
    }
    return this.done(p, now);
  }

  /** @param {Person} p @param {number} now */
  done(p, now) {
    this.store.put(p, now);
    return { status: 200, doc: this.listOf(p, now) };
  }

  /** A budget spent: the record keeps what it spent. @param {Person} p @param {number} now */
  busy(p, now) {
    this.store.put(p, now);
    return { status: 429 };
  }

  /** Whether `ip` may miss another code today, counting this one. @param {string} ip @param {number} now */
  miss(ip, now) {
    const day = utcDay(now);
    if (this.misses.day !== day) this.misses = { day, counts: new Map() };
    const key = createHash('sha256').update(`${this.salt}:${subscriberOf(ip)}`).digest('hex');
    this.misses.counts.set(key, (this.misses.counts.get(key) ?? 0) + 1);
  }

  /** @param {string} ip @param {number} now */
  missed(ip, now) {
    if (this.misses.day !== utcDay(now)) return 0;
    return this.misses.counts.get(createHash('sha256').update(`${this.salt}:${subscriberOf(ip)}`).digest('hex')) ?? 0;
  }

  /** @param {Person} p @param {string} typed @param {string} ip @param {number} now @returns {Answer} */
  add(p, typed, ip, now) {
    const code = cleanCode(typed);
    if (!code) return { status: 400 };
    if (this.missed(ip, now) >= MISSES || !this.store.spend(p, 'add', ADDS, now)) return this.busy(p, now);
    const id = this.store.byCode(code);
    const other = id ? this.store.get(id) : null;
    // a block, either way, reads as a code no one holds
    if (!other || p.blocked.includes(other.id) || other.blocked.includes(p.id)) {
      this.miss(ip, now);
      this.store.put(p, now);
      return { status: 404 };
    }
    if (other.id === p.id) return this.refused(p, 'self', now);
    if (SocialStore.linked(p, other.id)) return this.done(p, now);
    if (p.friends.length >= MAX_FRIENDS) return this.refused(p, 'full', now);
    if (other.friends.length >= MAX_FRIENDS) return this.refused(p, 'their full', now);
    p.friends.push({ id: other.id, at: now });
    other.friends.push({ id: p.id, at: now });
    other.news.push(p.id);
    this.store.write(`${other.id}.json`, other);
    return this.done(p, now);
  }

  /** @param {Person} p @param {string} why @param {number} now @returns {Answer} */
  refused(p, why, now) {
    this.store.put(p, now);
    return { status: 409, doc: { why } };
  }

  /** @param {Person} p @param {string} tag @param {boolean} block @param {number} now @returns {Answer} */
  cut(p, tag, block, now) {
    const id = friendByTag(p, tag);
    if (!id) return this.done(p, now);
    this.store.unlink(p, id);
    if (block && !p.blocked.includes(id)) p.blocked = [...p.blocked, id].slice(-MAX_BLOCKED);
    return this.done(p, now);
  }

  /** A friend's row without the name: their copy's scores and its day, cached ROW_MS. @param {string} id @param {number} now */
  rowOf(id, now) {
    const had = this.rows.get(id);
    if (had && now - had.at < ROW_MS) return had.row;
    const held = this.vault.heldOf(id);
    const scores = held ? scoresOf(held) : null;
    const at = this.vault.heldAt(id);
    const row = { tag: tagOf(id), endless: scores?.endless ?? 0, stars: scores?.stars ?? 0, day: at === null ? null : utcDay(at) };
    if (this.rows.size > 2000) this.rows.clear();
    this.rows.set(id, { at: now, row });
    return row;
  }

  /** What the panel shows: the player's code, name and duel wins, then the friends, best endless
   *  first; those who added the player since the last list are marked fresh. @param {Person} p @param {number} now */
  listOf(p, now) {
    /** @type {Row[]} */
    const friends = [];
    for (const f of p.friends) {
      const other = this.store.get(f.id);
      if (!other) continue;
      friends.push({ ...this.rowOf(f.id, now), name: other.name, ...(p.news.includes(f.id) ? { fresh: /** @type {true} */ (true) } : {}) });
    }
    friends.sort((a, b) => b.endless - a.endless || b.stars - a.stars);
    if (p.news.length) {
      p.news = [];
      this.store.put(p, now);
    }
    return { me: { code: p.code, name: p.name, wins: p.wins, tag: tagOf(p.id) }, friends };
  }
}
