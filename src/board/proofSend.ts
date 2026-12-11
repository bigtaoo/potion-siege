// Proofs of record runs for our server's board (server/proofDesk.mjs): an endless (tower) run that
// set a new best, or this week's best floor, is kept here as its replay, the week it ran under and
// the save the game had after it, and sent to the proof route (`…/l` → `…/p`). The server plays it
// again and ranks the wave it reaches; a score without one stays off the top of the board. Loaded
// only when a record is set or proofs wait from an earlier visit, so none of it is in the main chunk.

import type { Battle } from '../sim/battle';
import { takeReplay, type Replay } from '../sim/replay';
import { POST_MS, PROOF_KEY, type CopyKey, type CopySource, type Shelf } from './serverBoard';

/** The proofs kept: the highest waves. */
export const KEEP = 3;
/** The proof route's body cap (server/collectorLimits.mjs MAX_REPLAY); a bigger proof is not kept. */
export const MAX_PROOF = 256 * 1024;

export interface Proof {
  wave: number;
  week: string;
  save: string;
  replay: Replay;
}

/** Sends a body and answers the status, 0 when it never got there. */
export type Send = (url: string, body: string) => Promise<number>;

/** Where a board keeps and sends its proofs: the page's storage and fetch unless given (null: none). */
export interface ProofIo {
  shelf?: Shelf | null;
  send?: Send;
}

/** A record run as it ended: `time` is `b.time` then, so a run that went on (a revive) before
 *  this chunk came is not kept; its next end proves it. */
export interface ProofRun {
  b: Battle;
  time: number;
  week: string;
  save: string;
}

/** The board the proofs go out from (serverBoard.ts). */
export interface ProofBoard {
  readonly url: string;
  readonly copies: CopySource;
  readonly io: ProofIo;
  readonly platform: string;
  later(fn: () => void, ms: number): unknown;
}

/** The proof route beside the board route (`…/l` → `…/p`). */
export const proofUrl = (boardUrl: string): string => boardUrl.replace(/\/l$/, '/p');

const isProof = (p: unknown): p is Proof => {
  const o = p as Partial<Proof> | null;
  return !!o && typeof o.wave === 'number' && typeof o.week === 'string' && typeof o.save === 'string' && !!o.replay && typeof o.replay === 'object';
};

const keyOf = (p: Proof) => `${p.replay.seed}/${p.replay.hash}`;

/** The proofs that wait, best first. */
export function readProofs(shelf: Shelf): Proof[] {
  try {
    const list: unknown = JSON.parse(shelf.getItem(PROOF_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter(isProof) : [];
  } catch {
    return [];
  }
}

function writeProofs(shelf: Shelf, list: Proof[]): void {
  try {
    // an empty list is written, never removed: a host's store (Playgama's Bridge) has no remove
    shelf.setItem(PROOF_KEY, JSON.stringify(list));
  } catch {
    // a full or closed storage: the proofs go with this page
  }
}

/** The proof of `b` as it ended, under `week`, with the save after it. */
export const proofOf = (b: Battle, week: string, save: string): Proof => ({ wave: b.wave, week, save, replay: takeReplay(b) });

/** Keeps `p` among the waiting proofs (the same run once, the KEEP highest waves); answers the list. */
export function keepProof(shelf: Shelf, p: Proof): Proof[] {
  const list = readProofs(shelf).filter((q) => keyOf(q) !== keyOf(p));
  if (JSON.stringify(p).length <= MAX_PROOF) list.push(p);
  list.sort((a, b) => b.wave - a.wave);
  const kept = list.slice(0, KEEP);
  writeProofs(shelf, kept);
  return kept;
}

const fetchSend: Send = async (url, body) => {
  try {
    // text/plain (a string body's type) needs no preflight; the route answers with CORS headers
    return (await fetch(url, { method: 'POST', body, keepalive: body.length < 60_000 })).status;
  } catch {
    return 0;
  }
};

/** Whether the server is done with a proof it answered `status` to: taken (2xx), or one it will
 *  never take (400 malformed, 413 too big). Others (no copy yet, busy, down, offline) try again. */
export const settled = (status: number): boolean => (status >= 200 && status < 300) || status === 400 || status === 413;

/** Sends the waiting proofs as copy `copy` from `platform`, one at a time; the settled ones are dropped. */
export async function sendProofs(shelf: Shelf, url: string, copy: CopyKey, platform = '', send: Send = fetchSend): Promise<void> {
  for (const p of readProofs(shelf)) {
    const body = JSON.stringify({ id: copy.id, token: copy.token, ...(platform ? { platform } : {}), week: p.week, save: p.save, replay: p.replay });
    const status = await send(url, body);
    // re-read: a proof kept while this one was on its way stays
    if (settled(status)) writeProofs(shelf, readProofs(shelf).filter((q) => keyOf(q) !== keyOf(p)));
    else if (status === 0 || status === 429 || status >= 500) return;
  }
}

const localShelf = (): Shelf | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

const busy = new WeakSet<ProofBoard>();

/** Keeps `run`'s proof, if any, and sends the waiting ones POST_MS later (after the copy the post
 *  names); with no run, sends them now, one round per board at a time. Never throws. */
export async function proveFor(board: ProofBoard, run?: ProofRun): Promise<void> {
  const shelf = board.io.shelf === undefined ? localShelf() : board.io.shelf;
  if (!shelf) return;
  if (run) {
    if (run.b.time === run.time) keepProof(shelf, proofOf(run.b, run.week, run.save));
    board.later(() => void proveFor(board), POST_MS);
    return;
  }
  const copy = board.copies.copyKey();
  if (busy.has(board) || !copy) return;
  busy.add(board);
  try {
    await sendProofs(shelf, proofUrl(board.url), copy, board.platform, board.io.send);
  } catch {
    // they wait for the next record or visit
  } finally {
    busy.delete(board);
  }
}
