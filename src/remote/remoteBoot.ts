// The remote config at boot (server/remoteKeys.mjs has the rules): the game asks the collector
// for the signed table (GET /c) with a timeout while it loads, and keeps a table whose signature
// holds in storage (REMOTE_KEY) for the next launches. The launch runs with the freshest table in
// hand when the game is built, without waiting for the network: the one just fetched if it is in,
// else the one kept from before, else none (the built-in numbers). It is applied before the first
// battle and stays for the whole launch, so numbers never change mid-battle (src/sim/remote.ts).
//
// Offline, on a timeout, an error, a table that does not verify or no public key yet, the game
// runs on what it has. A 204 (no table on the server) drops the kept table. The request carries
// no ID; it goes where play statistics may go (startup.ts remoteUrl), so not on Yandex while
// collection is off there.

import { bucketOf, MAX_ENVELOPE, openEnvelope, setFor, verifyEnvelope, type RemoteTable } from '../../server/remoteKeys.mjs';
import type { KeyValueStore } from '../platform/types';
import type { RemoteInEffect } from '../sim/remote';

/** The kept envelope, as the collector served it. Not part of the save. */
export const REMOTE_KEY = 'mb.remote';
/** How long the request may take before the launch stops waiting for it. */
export const FETCH_MS = 4000;

export interface RemoteBootOptions {
  storage: KeyValueStore;
  /** The owner's public key; null: no table is fetched or taken. */
  key: JsonWebKey | null;
  /** GET /c on the collector; null: no request (no collector, or collection off). */
  url: string | null;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  timeoutMs?: number;
}

export class RemoteBoot {
  private kept: RemoteTable | null = null;
  private fetched: RemoteTable | null = null;
  /** The server said it has no table: the kept one no longer applies. */
  private cleared = false;
  /** Settles once the kept envelope has been checked; never rejects. */
  readonly keptChecked: Promise<void>;
  /** Settles once the request is done or given up; never rejects. */
  readonly fetchDone: Promise<void>;

  constructor(private readonly o: RemoteBootOptions) {
    let text: string | null = null;
    try {
      text = o.key ? o.storage.getItem(REMOTE_KEY) : null;
    } catch {
      // no storage: nothing kept
    }
    this.keptChecked = text ? this.check(text).then((t) => void (this.kept = t)) : Promise.resolve();
    this.fetchDone = o.key && o.url ? this.load(o.url) : Promise.resolve();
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
      if (res.status === 204) {
        this.cleared = true;
        this.keep('');
        return;
      }
      if (!res.ok) return;
      const text = await res.text();
      if (text.length > MAX_ENVELOPE) return;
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

  /** The table this launch runs with: the fetched one if it is in, else the kept one. */
  table(): RemoteTable | null {
    return this.fetched ?? (this.cleared ? null : this.kept);
  }

  /** What the launch runs with for the player with install ID `uid` ('' or null: no bucket yet,
   *  so only the table's own set), or null for the built-in numbers. */
  inEffect(uid: string | null): RemoteInEffect | null {
    const t = this.table();
    if (!t) return null;
    const { set, arm } = setFor(t, uid ? bucketOf(uid) : undefined);
    return { id: t.id, set, ...(arm !== undefined && { arm }) };
  }
}

/** The `cfg` events carry for what is in effect: `id`, `id:arm`, or '' for none. */
export const cfgOf = (r: RemoteInEffect | null): string => (r ? (r.arm ? `${r.id}:${r.arm}` : r.id) : '');
