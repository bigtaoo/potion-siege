// GET /c: the remote config table, as the owner signed it (scripts/remoteConfig.mjs sign) and
// copied it to the collector's directory as remote.json. The collector serves it while it holds
// a table the rules allow (server/remoteKeys.mjs openEnvelope), re-read when the file changes, and
// answers 204 when there is none or it is refused, so the game keeps its built-in numbers. The
// signature is checked by the game, not here: the box never holds a key, so whoever gets at the
// box cannot make a table the game takes. A table's events are checked here too (eventKeys.mjs),
// so a box that still runs the rules from before events refuses such a table and answers 204,
// which clears every player's kept table: install this file before signing a table with events.
//
// The answer exposes its Date header to the page (Access-Control-Expose-Headers): the game reads
// the server's time from it (Date plus Age) where the host gives none (src/live/serverTime.ts).

import { readFileSync, statSync } from 'node:fs';
import { cleanEvents } from './eventKeys.mjs';
import { BUCKETS, openEnvelope, setFor } from './remoteKeys.mjs';

/** The table's file name in the collector's directory. */
export const CONFIG_FILE = 'remote.json';
/** How long a browser may keep the answer: a new table reaches every player within this. */
export const CONFIG_MAX_AGE = 300;

export class RemoteConfig {
  /** The file's mtime when last read, or null when it was not there. @type {number | null} */
  mtime = null;
  /** The envelope to serve, or null for none. @type {string | null} */
  text = null;
  /** The table served now, and the one served before it (null: none): a board run's overrides must
   *  be one of theirs (servedSets, src/sim/runProof.ts servedRemote). A player may still run on the one before,
   *  kept from an earlier launch. @type {import('./remoteKeys.mjs').RemoteTable | null} */
  table = null;
  /** @type {import('./remoteKeys.mjs').RemoteTable | null} */
  before = null;

  /** @param {string} file @param {(line: string) => void} [log] */
  constructor(file, log = console.log) {
    this.file = file;
    this.log = log;
  }

  /** The envelope to serve as JSON text, or null when there is no table to serve. */
  current() {
    let mtime = null;
    try {
      mtime = statSync(this.file).mtimeMs;
    } catch {
      // no table
    }
    if (mtime === this.mtime) return this.text;
    this.mtime = mtime;
    if (mtime === null) {
      if (this.text) this.log('remote config: the table is gone, serving none');
      this.serve(null);
      return (this.text = null);
    }
    let raw = '';
    try {
      raw = String(readFileSync(this.file));
    } catch {
      // gone between stat and read: the next request sees it
    }
    const env = openEnvelope(raw, cleanEvents);
    if (env.errors.length) {
      this.log(`remote config: ${this.file} refused, serving none: ${env.errors.slice(0, 5).join('; ')}`);
      this.serve(null);
      return (this.text = null);
    }
    this.log(`remote config: serving table ${env.table.id}`);
    this.serve(env.table);
    return (this.text = JSON.stringify({ body: env.body, sig: env.sig }));
  }

  /** Moves the served table to `next`, keeping the one it replaces as `before`. @param {import('./remoteKeys.mjs').RemoteTable | null} next */
  serve(next) {
    if (JSON.stringify(next) === JSON.stringify(this.table)) return;
    if (this.table) this.before = this.table;
    this.table = next;
  }

  /** The tables a board run's overrides may come from: the one served now (read again if its file
   *  changed) and the one before it. */
  tables() {
    this.current();
    return [this.table, this.before];
  }

  /** What a board run's overrides may be: servedSets of tables(). */
  served() {
    return servedSets(this.tables());
  }

  /** Answers GET /c. @param {import('node:http').ServerResponse} res @param {Record<string, string>} cors */
  answer(res, cors) {
    const text = this.current();
    const cache = { 'Cache-Control': `public, max-age=${CONFIG_MAX_AGE}`, 'Access-Control-Expose-Headers': 'Date, Age' };
    if (!text) return res.writeHead(204, { ...cors, ...cache }).end();
    res.writeHead(200, { ...cors, ...cache, 'Content-Type': 'application/json' }).end(text);
  }
}

/** Every overrides value a game can run on from `tables` (src/remote/remoteBoot.ts inEffect): each
 *  table's own set, and each bucket's set with its arm, once each. The sim checks a board run's
 *  overrides against these (src/sim/runProof.ts servedRemote) without the rules module.
 *  @param {readonly (import('./remoteKeys.mjs').RemoteTable | null)[]} tables */
export function servedSets(tables) {
  /** @type {Map<string, { id: string, set: Record<string, unknown>, arm?: string }>} */
  const out = new Map();
  for (const t of tables) {
    if (!t) continue;
    for (const bucket of [undefined, ...Array.from({ length: BUCKETS }, (_, i) => i)]) {
      const { set, arm } = setFor(t, bucket);
      const value = { id: t.id, set, ...(arm !== undefined && { arm }) };
      out.set(JSON.stringify(value), value);
    }
  }
  return [...out.values()];
}
