// The friends' side of the server (POST /f friends.mjs, POST /d duels.mjs): one small file per
// player who opened the friends panel, <data>/social/<id>.json, named by their save copy's id
// (saveVault.mjs), and the index of friend codes, <data>/social/codes.json, held in memory.
// Nothing is kept for a player until they ask for their code (op 'me'). A record no request has
// touched in KEEP_MONTHS goes, and so does one whose save copy has gone (a deletion request,
// public/privacy.html §9, or the vault's own 14 months), with its links on the friends' side.

import { randomInt } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** A record no request touched for this long goes (public/privacy.html §8). */
export const KEEP_MONTHS = 14;
/** One player's record, at most: the oldest duels drop out first. */
export const MAX_RECORD = 16 * 1024;
/** Friends a player can have. */
export const MAX_FRIENDS = 50;
/** Players a player can block. */
export const MAX_BLOCKED = 200;
/** Duels a record lists (sent and received). */
export const MAX_DUELS = 100;
/** Words in the name lists (src/social/lang/en.ts adj, noun): adjectives, nouns, and a number 0-99. */
export const ADJECTIVES = 32;
export const NOUNS = 64;

/** Crockford's base32: no I, L, O or U, so a code read aloud or by hand comes through. */
export const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ID = /^[0-9a-f]{24}$/;
const CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/;

/**
 * A player's record.
 * @typedef {{ id: string, at: number }} Link
 * @typedef {{ day: string, add: number, miss: number, reset: number, rename: number, send: number }} Spent
 * @typedef {{ id: string, code: string, name: number[], since: number, seen: number, friends: Link[], blocked: string[],
 *   news: string[], duels: string[], wins: number, spent: Spent }} Person
 */

/** @param {number} ms */
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/** A fresh friend code: 8 characters, 40 random bits, nothing to do with the id. */
export const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(32)]).join('');

/** A generated name: an adjective, a noun and a number, each an index into the name lists. */
export const newName = () => [randomInt(ADJECTIVES), randomInt(NOUNS), randomInt(100)];

/** A code as a player typed it, made whole (any case, dashes and spaces, O for 0, I or L for 1), or null. @param {unknown} text */
export function cleanCode(text) {
  if (typeof text !== 'string' || text.length > 20) return null;
  const code = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return CODE.test(code) ? code : null;
}

/** Whether `v` is a person's record as stored. @param {unknown} v @returns {v is Person} */
function isPerson(v) {
  const p = /** @type {Partial<Person> | null} */ (v);
  return !!p && typeof p === 'object' && typeof p.id === 'string' && ID.test(p.id) && typeof p.code === 'string' && Array.isArray(p.name) &&
    Array.isArray(p.friends) && Array.isArray(p.blocked) && Array.isArray(p.news) && Array.isArray(p.duels) && !!p.spent;
}

export class SocialStore {
  /**
   * @param {string} dir <data>/social
   * @param {{ heldAt?: (id: string) => number | null, log?: (line: string) => void }} [opts] heldAt: when the save copy
   *   `id` was last written, or null when there is none (the record goes with it)
   */
  constructor(dir, { heldAt = () => 0, log = console.log } = {}) {
    this.dir = dir;
    this.heldAt = heldAt;
    this.log = log;
    mkdirSync(dir, { recursive: true });
    /** code → id. @type {Map<string, string>} */
    this.codes = new Map();
    const index = this.read('codes.json');
    if (index && typeof index === 'object') {
      for (const [code, id] of Object.entries(index)) if (CODE.test(code) && ID.test(String(id))) this.codes.set(code, String(id));
    }
  }

  /** @param {string} name */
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

  /** @param {string} name */
  remove(name) {
    try {
      unlinkSync(join(this.dir, name));
    } catch {
      // gone already
    }
  }

  writeCodes() {
    this.write('codes.json', Object.fromEntries(this.codes));
  }

  /** The record of `id`, or null when they never asked for a code. @param {string} id @returns {Person | null} */
  get(id) {
    if (!ID.test(id)) return null;
    const p = this.read(`${id}.json`);
    return isPerson(p) ? p : null;
  }

  /** The record of `id`, made now (a code, a name) when there is none. @param {string} id @param {number} now @returns {Person} */
  open(id, now) {
    const had = this.get(id);
    if (had) return had;
    /** @type {Person} */
    const p = { id, code: this.freeCode(), name: newName(), since: now, seen: now, friends: [], blocked: [], news: [], duels: [], wins: 0,
      spent: { day: dayOf(now), add: 0, miss: 0, reset: 0, rename: 0, send: 0 } };
    this.codes.set(p.code, id);
    this.writeCodes();
    this.put(p, now);
    return p;
  }

  /** A code no one holds. */
  freeCode() {
    for (;;) {
      const code = newCode();
      if (!this.codes.has(code)) return code;
    }
  }

  /** Whose code `code` is, or null. @param {string} code */
  byCode(code) {
    return this.codes.get(code) ?? null;
  }

  /** A new code for `p`; the old one stops working at once. @param {Person} p */
  newCode(p) {
    this.codes.delete(p.code);
    p.code = this.freeCode();
    this.codes.set(p.code, p.id);
    this.writeCodes();
  }

  /** Keeps `p`, seen at `now`; a record over MAX_RECORD loses its oldest duels. @param {Person} p @param {number} now */
  put(p, now) {
    p.seen = now;
    p.duels = p.duels.slice(-MAX_DUELS);
    while (JSON.stringify(p).length > MAX_RECORD && p.duels.length) p.duels.shift();
    this.write(`${p.id}.json`, p);
  }

  /**
   * Spends one of `key` today for `p`, or false when `max` are spent already (the day turns at UTC midnight).
   * @param {Person} p @param {'add' | 'miss' | 'reset' | 'rename' | 'send'} key @param {number} max @param {number} now
   */
  spend(p, key, max, now) {
    const day = dayOf(now);
    if (p.spent.day !== day) p.spent = { day, add: 0, miss: 0, reset: 0, rename: 0, send: 0 };
    if ((p.spent[key] ?? 0) >= max) return false;
    p.spent[key] = (p.spent[key] ?? 0) + 1;
    return true;
  }

  /** Whether `a` and `b` are friends. @param {Person} a @param {string} b */
  static linked(a, b) {
    return a.friends.some((f) => f.id === b);
  }

  /** Unlinks `a` and `b` on both sides; the other's record is written, `a`'s is the caller's. @param {Person} a @param {string} b */
  unlink(a, b) {
    a.friends = a.friends.filter((f) => f.id !== b);
    a.news = a.news.filter((n) => n !== b);
    const other = this.get(b);
    if (other && SocialStore.linked(other, a.id)) {
      other.friends = other.friends.filter((f) => f.id !== a.id);
      other.news = other.news.filter((n) => n !== a.id);
      this.write(`${other.id}.json`, other);
    }
  }

  /** Drops the record of `id`, its code and its links on its friends' side. @param {string} id */
  drop(id) {
    const p = this.get(id);
    if (!p) return;
    for (const f of [...p.friends]) this.unlink(p, f.id);
    if (this.codes.get(p.code) === id) {
      this.codes.delete(p.code);
      this.writeCodes();
    }
    this.remove(`${id}.json`);
  }

  /** The ids with a record. @returns {string[]} */
  ids() {
    return readdirSync(this.dir).filter((f) => /^[0-9a-f]{24}\.json$/.test(f)).map((f) => f.slice(0, 24));
  }

  /** Drops the records untouched for KEEP_MONTHS, and those whose save copy is gone. @param {number} now */
  prune(now) {
    const cutoff = new Date(now);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - KEEP_MONTHS);
    let n = 0;
    for (const id of this.ids()) {
      const p = this.get(id);
      if (p && p.seen >= cutoff.getTime() && this.heldAt(id) !== null) continue;
      if (p) this.drop(id);
      else this.remove(`${id}.json`);
      n++;
    }
    // a code whose record is gone (a crash between the two writes)
    let stale = false;
    for (const [code, id] of this.codes) {
      if (this.get(id)?.code === code) continue;
      this.codes.delete(code);
      stale = true;
    }
    if (stale) this.writeCodes();
    if (n) this.log(`collector: dropped ${n} social record(s)`);
    return n;
  }
}
