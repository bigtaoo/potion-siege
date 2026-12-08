// Proofs of record runs for our server's board (server/proofDesk.mjs): an endless (tower) run that
// set a new best, or this week's best floor, is kept here as its replay, the week it ran under and
// the save the game had after it, and sent to the proof route (`…/l` → `…/p`). The server plays it
// again and ranks the wave it reaches; a score without one stays off the top of the board. Loaded
// only when a record is set or proofs wait from an earlier visit, so none of it is in the main chunk.

import type { Battle } from '../sim/battle';
import { takeReplay, type Replay } from '../sim/replay';
import { PROOF_KEY, type CopyKey, type Shelf } from './serverBoard';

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
    if (list.length) shelf.setItem(PROOF_KEY, JSON.stringify(list));
    else shelf.removeItem(PROOF_KEY);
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
