// Our server's leaderboards (POST /l and GET /l, server/leaderboard.mjs). A player is their save
// copy on the server (save/saveVault.ts): a post names the copy's id and brings its secret, and the
// server ranks the scores of the copy it holds, so the copy goes out first (flush) and the post
// follows POST_MS later. The numbers handed to submit() and daily() only decide whether anything
// changed. A post names the platform it came from, so the server keeps every host's scores (Playgama's
// too, beside Bridge's boards) and reads a board per platform or across all. A record endless run
// also sends its replay (prove(), proofSend.ts, loaded only then), which the server plays again
// before the score ranks among the top.

import { PROOF_KEY } from '../core/keys';
import type { Battle } from '../sim/battle';
import { dayOf } from '../sim/daily';
import { weekOf } from '../sim/week';
import type { ProofIo, ProofRun } from './proofSend';
import type { BoardId, BoardPage, BoardRow, Leaderboard, Scores } from './types';

/** How long after sending the save copy the post goes, so the server ranks the new copy. */
export const POST_MS = 3000;
/** Rows asked for. */
export const ROWS = 10;
/** A query given up after this, as offline. */
export const FETCH_MS = 6000;

export type Get = (url: string, signal: AbortSignal) => Promise<unknown>;
export type Post = (url: string, body: string) => void;
/** Where proofs wait: the page's localStorage, or the platform's shelf (Platform.shelf). */
export type Shelf = Pick<Storage, 'getItem' | 'setItem'>;

export { PROOF_KEY };

export interface CopyKey {
  id: string;
  token: string;
}

/** What the server board needs of the save keeper (save/saveKeeper.ts). */
export interface CopySource {
  /** This device's copy on our server, or null before it has one (no battle played yet). */
  copyKey(): CopyKey | null;
  /** Sends the copy that waits for the server now. */
  flush(): void;
}

const fetchGet: Get = async (url, signal) => {
  const res = await fetch(url, { signal });
  return res.ok ? res.json() : null;
};

// text/plain (a string body's type) avoids a CORS preflight
const fetchPost: Post = (url, body) => void fetch(url, { method: 'POST', body, mode: 'no-cors', keepalive: true }).catch(() => {});

/** The board route beside the save route (`…/s` → `…/l`). */
export const boardUrl = (vaultUrl: string): string => vaultUrl.replace(/\/s$/, '/l');

const rowOf = (r: unknown, me = false): BoardRow | null => {
  const o = r as { rank?: unknown; tag?: unknown; score?: unknown; me?: unknown } | null;
  if (!o || typeof o.rank !== 'number' || typeof o.tag !== 'string' || typeof o.score !== 'number') return null;
  return { rank: o.rank, name: o.tag, score: o.score, ...(me || o.me === true ? { me: true } : {}) };
};

export class ServerBoard implements Leaderboard {
  private sent = '';
  private timer: unknown = null;
  private scores: Scores = { endless: 0, stars: 0 };
  private wave = 0;
  private floor = 0;

  constructor(
    readonly url: string,
    readonly copies: CopySource,
    readonly io: { get?: Get; post?: Post; later?: (fn: () => void, ms: number) => unknown } & ProofIo = {},
    readonly platform = '',
    private readonly now: () => Date = () => new Date(),
  ) {
    // proofs left from an earlier visit (offline, or the page closed first)
    try {
      const kept = (io.shelf === undefined ? globalThis.localStorage : io.shelf)?.getItem(PROOF_KEY);
      // a third character: more than the empty list `[]` a sent round leaves
      if (kept?.[2]) this.later(() => this.proofs(), POST_MS);
    } catch {
      // no storage: nothing waits
    }
  }

  later(fn: () => void, ms: number): unknown {
    return (this.io.later ?? ((f, t) => setTimeout(f, t)))(fn, ms);
  }

  /** A record endless run `b` under `week`, with the save after it: its replay goes to the server,
   *  after the copy the post names (proofSend.ts). Never throws. */
  prove(b: Battle, week: string, save: string): void {
    this.proofs({ b, time: b.time, week, save });
  }

  private proofs(run?: ProofRun): void {
    void import('./proofSend').then((m) => m.proveFor(this, run)).catch(() => {});
  }

  submit(scores: Scores): void {
    this.scores = { endless: scores.endless, stars: scores.stars };
    this.post();
  }

  /** The server reads the day's wave from the copy's challenge; this only says a run ended. */
  daily(wave: number): void {
    if (!(wave >= 1)) return;
    this.wave = Math.floor(wave);
    this.post();
  }

  /** The server reads the week's floor from the copy too; this only says a new best was set. */
  weekly(floor: number): void {
    if (!(floor >= 1)) return;
    this.floor = Math.floor(floor);
    this.post();
  }

  private post(): void {
    const { endless, stars } = this.scores;
    const key = `${endless}/${stars}/${this.wave}/${this.floor}`;
    if (key === this.sent || (endless === 0 && stars === 0 && this.wave === 0 && this.floor === 0) || this.timer !== null) return;
    try {
      this.copies.flush();
    } catch {
      // the copy goes on the next change; the post then finds the older one
    }
    this.timer = this.later(() => {
      this.timer = null;
      const copy = this.copies.copyKey();
      if (!copy) return;
      this.sent = key;
      try {
        (this.io.post ?? fetchPost)(this.url, JSON.stringify({ id: copy.id, token: copy.token, ...(this.platform ? { platform: this.platform } : {}) }));
      } catch {
        this.sent = '';
      }
    }, POST_MS);
  }

  async top(board: BoardId): Promise<BoardPage | null> {
    const me = this.copies.copyKey()?.id;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), FETCH_MS);
    try {
      // the weekly board is read for this player's own week (the server's default is its UTC week)
      const week = board === 'weekly' ? `&day=${weekOf(dayOf(this.now()))}` : '';
      const doc = (await (this.io.get ?? fetchGet)(`${this.url}?board=${board}&n=${ROWS}${me ? `&me=${me}` : ''}${week}`, abort.signal)) as { rows?: unknown; me?: unknown } | null;
      if (!doc || !Array.isArray(doc.rows)) return null;
      const rows = doc.rows.map((r) => rowOf(r)).filter((r): r is BoardRow => r !== null);
      return { board, rows, me: rowOf(doc.me, true) };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}

/** The server board for the save route `vault`, posting as `platform`, or null where no copy goes
 *  to our server. */
export const serverBoard = (vault: string | null, copies: CopySource, platform = '', io: ProofIo = {}): ServerBoard | null =>
  vault ? new ServerBoard(boardUrl(vault), copies, io, platform) : null;
