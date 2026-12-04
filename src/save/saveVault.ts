// Our server's copy of a player's save (the collector's /s, scripts/saveVault.mjs): every change
// goes up a little later (SEND_MS) or at once when the page is hidden, under the copy's random id
// and secret (saveMirror.ts). A signed-in portal account's copy is also found by the account's
// host and hash, which the game asks for at boot (FETCH_MS at most): a save its host lost comes
// back from there (saveCopies.ts). The server hands it only to the device the account is bound to
// (the first to write for it), proven by that device's copy's id and secret, or to one that
// brings a CrazyGames token of the account (scripts/saveVault.mjs, scripts/cgToken.mjs). A game
// service rather than play statistics: sent whatever the player's statistics choice
// (public/privacy.html §2).

import { GUEST, type Owner, type SaveCopy } from './saveCopies';
import type { MirrorCopy } from './saveMirror';

/** How long a change waits before it goes up, so a burst of saves sends one. */
export const SEND_MS = 10_000;
/** How long boot waits for the server's copy of an account. */
export const FETCH_MS = 1500;
/** keepalive requests share about 64 KB in flight per page; a bigger body goes as a plain fetch. */
const KEEPALIVE_MAX = 60_000;

/** The collector's save route beside its events one (VITE_ANALYTICS_URL ends in /e). */
export const vaultUrl = (eventsUrl: string): string => `${eventsUrl.replace(/\/e$/, '')}/s`;

/** What POST /s takes. */
export interface VaultPost {
  id: string;
  token: string;
  /** The account's host and hash, for a portal account's copy. */
  acct?: string;
  /** A CrazyGames token of the account, which lets this device take the account's copy over. */
  cg?: string;
  at: number;
  save: string;
}

/** What POST /s/get takes. */
export interface VaultRead {
  acct: string;
  id?: string;
  token?: string;
  cg?: string;
}

/** What proves this device to the server: its copy's id and secret, and a CrazyGames token. */
export interface Proof {
  key?: { id: string; token: string } | null;
  cg?: string | null;
}

/** An account's owner as the server knows it ('pg:<hash>' → 'pg-<hash>'), or null for a guest. */
export const acctOf = (owner: Owner): string | null => (owner === GUEST ? null : owner.replace(':', '-'));

/** POSTs `body` and resolves to the answer's JSON, null when there is none. */
export type Get = (url: string, body: string, signal: AbortSignal) => Promise<unknown>;
export type Post = (url: string, body: string) => void;

const fetchGet: Get = async (url, body, signal) => {
  // text/plain (a string body's type): no preflight, and the answer is readable (CORS *)
  const res = await fetch(url, { method: 'POST', body, signal });
  return res.status === 200 ? res.json() : null;
};

const fetchPost: Post = (url, body) => {
  // text/plain (a string body's type) avoids a CORS preflight
  void fetch(url, { method: 'POST', body, mode: 'no-cors', keepalive: body.length <= KEEPALIVE_MAX }).catch(() => {});
};

/** The server's copy of `owner`, an account, for this device (`proof`); null for a guest, when
 *  there is none for it, or after FETCH_MS. */
export async function fetchCopy(url: string, owner: Owner, proof: Proof = {}, get: Get = fetchGet, ms = FETCH_MS): Promise<SaveCopy | null> {
  const acct = acctOf(owner);
  if (!acct) return null;
  const ask: VaultRead = { acct, ...(proof.key ? { id: proof.key.id, token: proof.key.token } : {}), ...(proof.cg ? { cg: proof.cg } : {}) };
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), ms);
  try {
    const doc = (await get(`${url}/get`, JSON.stringify(ask), abort.signal)) as { at?: unknown; save?: unknown } | null;
    if (!doc || typeof doc.save !== 'string' || typeof doc.at !== 'number') return null;
    return { owner, at: doc.at, save: doc.save };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Sends the latest copy SEND_MS after a change, or at once on `flush` (the page hidden). */
export class VaultUpload {
  private waiting: VaultPost | null = null;
  private timer: unknown = null;
  /** A CrazyGames token of the account, sent with its copies while it lasts (an hour). */
  cg: string | null = null;

  constructor(
    private readonly url: string,
    private readonly post: Post = fetchPost,
    private readonly timers: { set: (fn: () => void, ms: number) => unknown; clear: (t: unknown) => void } = {
      set: (fn, ms) => setTimeout(fn, ms),
      clear: (t) => clearTimeout(t as ReturnType<typeof setTimeout>),
    },
  ) {}

  queue(copy: MirrorCopy): void {
    const acct = acctOf(copy.owner);
    const cg = acct?.startsWith('cg-') && this.cg ? { cg: this.cg } : {};
    this.waiting = { id: copy.id, token: copy.token, ...(acct ? { acct, ...cg } : {}), at: copy.at, save: copy.save };
    if (this.timer === null) this.timer = this.timers.set(() => this.flush(), SEND_MS);
  }

  flush(): void {
    if (this.timer !== null) this.timers.clear(this.timer);
    this.timer = null;
    const body = this.waiting;
    this.waiting = null;
    if (!body) return;
    try {
      this.post(this.url, JSON.stringify(body));
    } catch {
      // the next change sends it again
    }
  }

  /** Hidden and leaving pages send what waits. */
  listen(doc: Pick<Document, 'addEventListener' | 'visibilityState'>, win: Pick<Window, 'addEventListener'>): this {
    doc.addEventListener('visibilitychange', () => {
      if (doc.visibilityState === 'hidden') this.flush();
    });
    win.addEventListener('pagehide', () => this.flush());
    return this;
  }
}
