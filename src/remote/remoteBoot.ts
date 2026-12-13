// The remote config at boot (server/remoteKeys.mjs has the rules): the game asks the collector
// for the signed table (GET /c) with a timeout while it loads, and keeps a table whose signature
// holds in storage (REMOTE_KEY) for the next launches. The launch runs with the freshest table in
// hand when the game is built, without waiting for the network: the one just fetched if it is in,
// else the one kept from before, else none (the built-in numbers). It is applied before the first
// battle and stays for the whole launch, so numbers never change mid-battle (src/sim/remote.ts).
//
// Offline, on a timeout, an error, a table that does not verify or no public key yet, the game
// runs on what it has. A 204 (no table on the server) drops the kept table. The request carries
// no ID; it goes where play statistics may go (remoteStart.ts remoteUrl), so not on Yandex while
// collection is off there. Those hosts (Playgama's site, Yandex) read the signed table shipped in
// the package instead (bundled.json, a chunk of its own), checked just as a fetched one.

import { MAX_ENVELOPE, utf8Bytes, openEnvelope, setFor, verifyEnvelope, type RemoteTable } from '../../server/remoteKeys.mjs';
import type { KeyValueStore } from '../platform/types';
import { REMOTE_KEY } from '../core/keys';
import type { ServerClock } from '../sim/live/liveTime';
import type { RemoteInEffect } from '../sim/remote';
import { clockFromHeaders } from './configClock';

export { REMOTE_KEY };
/** How long the request may take before the launch stops waiting for it. */
export const FETCH_MS = 4000;

export interface RemoteBootOptions {
  storage: KeyValueStore;
  /** The owner's public key; null: no table is fetched or taken. */
  key: JsonWebKey | null;
  /** GET /c on the collector; null: no request (no collector, or collection off). */
  url: string | null;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  /** Loads the envelope shipped in the package (remoteStart.ts shipsTable); absent: none. */
  packed?: () => Promise<string>;
  timeoutMs?: number;
}

export class RemoteBoot {
  private kept: RemoteTable | null = null;
  private fetched: RemoteTable | null = null;
  /** The table shipped in the package, where the game asks no server. */
  private shipped: RemoteTable | null = null;
  /** The server said it has no table: the kept one no longer applies. */
  private cleared = false;
  /** The server's time from the answer's headers (S20 §5.2), whatever the answer was. */
  private clock: ServerClock | null = null;
  /** Settles once the kept envelope has been checked; never rejects. */
  readonly keptChecked: Promise<void>;
  /** Settles once the request is done or given up; never rejects. */
  readonly fetchDone: Promise<void>;
  /** Settles once the kept and the shipped tables have been checked; never rejects. */
  readonly inHand: Promise<void>;

  constructor(private readonly o: RemoteBootOptions) {
    let text: string | null = null;
    try {
      text = o.key ? o.storage.getItem(REMOTE_KEY) : null;
    } catch {
      // no storage: nothing kept
    }
    this.keptChecked = text ? this.check(text).then((t) => void (this.kept = t)) : Promise.resolve();
    this.fetchDone = o.key && o.url ? this.load(o.url) : Promise.resolve();
    const packed = o.key && o.packed ? this.unpack(o.packed) : null;
    this.inHand = packed ? Promise.all([this.keptChecked, packed]).then(() => {}) : this.keptChecked;
  }

  /** The shipped table, if its chunk loads within the timeout and it verifies; not kept in storage. */
  private async unpack(load: () => Promise<string>): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<null>((done) => (timer = setTimeout(() => done(null), this.o.timeoutMs ?? FETCH_MS)));
    try {
      const text = await Promise.race([load(), late]);
      if (text) this.shipped = await this.check(text.trim());
    } catch {
      // the chunk did not load: the launch runs on what it has
    } finally {
      clearTimeout(timer);
    }
  }

  /** The table in `text` when it is one the rules allow with a signature that holds, else null. */
  private async check(text: string): Promise<RemoteTable | null> {
    const key = this.o.key;
    const env = openEnvelope(text);
    if (!key || env.errors.length) return null;
    return (await verifyEnvelope(env, key)) ? env.table : null;
  }

  private async load(url: string): Promise<void> {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => ctl?.abort(), this.o.timeoutMs ?? FETCH_MS);
    try {
      const res = await (this.o.fetch ?? fetch)(url, { signal: ctl?.signal, credentials: 'omit' });
      this.clock = clockFromHeaders(res.headers, performance.now());
      if (res.status === 204) {
        this.cleared = true;
        this.keep('');
        return;
      }
      if (!res.ok) return;
      const text = await res.text();
      if (utf8Bytes(text) > MAX_ENVELOPE) return;
      const table = await this.check(text);
      // a table that does not verify leaves the kept one as it was
      if (!table) return;
      this.fetched = table;
      this.keep(text);
    } catch {
      // offline, timed out or refused: the launch runs on what it has
    } finally {
      clearTimeout(timer);
    }
  }

  private keep(text: string): void {
    try {
      this.o.storage.setItem(REMOTE_KEY, text);
    } catch {
      // storage full or gone: fetched again next launch
    }
  }

  /** The server's time from GET /c, or null (no answer, or no Date header the page may read). */
  serverClock(): ServerClock | null {
    return this.clock;
  }

  /** Whether the server said this launch which table is current (one fetched, or a 204). Only
   *  then is an event missing from the table taken as ended (S20): a kept table may be older than
   *  the save, as after a save copied from another device. A shipped table never is: the package
   *  may be older than the save too. */
  fresh(): boolean {
    return this.cleared || this.fetched !== null;
  }

  /** The table this launch runs with: the fetched one if it is in, else the shipped one, else the kept one. */
  table(): RemoteTable | null {
    return this.fetched ?? this.shipped ?? (this.cleared ? null : this.kept);
  }

  /** What the launch runs with for the player in `bucket` (Analytics.bucket; undefined: only the
   *  table's own set), or null for the built-in numbers. */
  inEffect(bucket?: number): RemoteInEffect | null {
    const t = this.table();
    if (!t) return null;
    const { set, arm } = setFor(t, bucket);
    return { id: t.id, set, ...(arm !== undefined && { arm }) };
  }
}

/** The `cfg` events carry for what is in effect: `id`, `id:arm`, or '' for none. */
export const cfgOf = (r: RemoteInEffect | null): string => (r ? (r.arm ? `${r.id}:${r.arm}` : r.id) : '');
