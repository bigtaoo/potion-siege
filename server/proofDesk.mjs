// The proofs behind the endless and weekly boards' top rows (server/boardTrust.mjs). POST /p
// brings a tower run's replay for a save copy (its id and secret, as POST /l), the week the run
// was climbed in and the save the run was set up from; the desk queues it on disk
// (<data>/proofs/<id>-<key>.json, so a restart keeps it) and plays each in turn in a worker
// thread (server/proofCheck.mjs) with the game's own sim. A replay that does not play back to its
// hash, or was not set up the way the save sets up a tower run (src/sim/runProof.ts), proves
// nothing: it is logged (console and <data>/proofs/rejected.ndjson) and the copy's entries stay
// below the proven rows. A run that plays back proves its wave for the endless board and, in its
// week, the weekly board (the book, boards/proofs.json), and the copy's scores are posted again.
// A save is still the player's file: a forged one with stronger potions than it earned that
// plays a real run proves that run (no economy check). A friend duel's run (server/duels.mjs) waits
// in the same queue (kind 'duel', with the seed and remote overrides the duel was set on) and its
// verdict goes back to the duels, not to the boards.
//
// A board run's remote overrides must be none or ones this collector serves (deps.served: what
// the remote config's tables set). One address (subscriberOf: an IPv6 /64) may have PER_SOURCE proofs
// waiting, counted in memory only (the address is not written). A verdict is booked before its
// proof leaves the disk, so a crash between keeps the proof, not loses it. The checks down (no sim
// bundle, a verdict that could not be booked) hold the queue; the hourly tick clears that and
// tries again, and drops proofs past WAIT_MS.

import { appendFileSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanPost, datesAt, KEEP_MONTHS, mondayOf } from './leaderboard.mjs';
import { checkRun } from './proofCheck.mjs';
import { MAX_SAVE, subscriberOf } from './saveVault.mjs';

/** Proofs waiting for one copy, and for all, at most. */
export const PER_ID = 3;
/** Proofs waiting from one address (subscriberOf), so one source cannot fill the queue. */
export const PER_SOURCE = 10;
export const MAX_QUEUE = 200;
/** A proof waiting longer than this (the checks down) goes. */
export const WAIT_MS = 2 * 86_400_000;
/** The rejection log stops growing past this. */
export const MAX_LOG = 4 * 1024 * 1024;
/** Proofs remembered as already taken, so the same one sent again is not played again. */
const SEEN = 2000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** @typedef {import('./leaderboard.mjs').BoardId} BoardId */
/** @typedef {import('./leaderboard.mjs').BoardEntry} BoardEntry */
/** @typedef {import('./proofCheck.mjs').Verdict} Verdict */
/** One copy's proven scores: the endless board's best wave, and the weekly board's for a week. @typedef {{
 *   at: number, endless?: number, weekly?: { day: string, score: number } }} Proof */
/** What a duel's run must have been set on. @typedef {{ seed: number, remote: unknown }} Want */
/** A queued proof: a board's, or a duel's (`cid`, the `side` that played it, and what it must match).
 *  @typedef {{ id: string, platform: string, week: string, save: string, replay: unknown, at: number,
 *   kind?: 'duel', cid?: string, side?: string, want?: Want }} Job */
/** Where a duel's verdict goes. @typedef {{ settled: (job: Job, v: Verdict) => void }} DuelDesk */

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** The proven scores, one record per copy id, in boards/proofs.json beside the boards (so the backups keep it). */
export class ProofBook {
  /** @param {string} dir the boards' directory @param {(line: string) => void} [log] */
  constructor(dir, log = console.log) {
    this.path = join(dir, 'proofs.json');
    this.log = log;
    /** Whether there was no book yet: the boards of before get theirs (seed). */
    this.fresh = false;
    /** @type {Record<string, Proof>} */
    this.book = {};
    try {
      const doc = JSON.parse(String(readFileSync(this.path)));
      if (isObject(doc)) this.book = /** @type {Record<string, Proof>} */ (doc);
    } catch {
      this.fresh = true;
    }
  }

  /** The best score proven for `id` on `board` (`day`'s week on the weekly board), 0 for none.
   *  @param {string} id @param {BoardId} board @param {string} day */
  proven(id, board, day) {
    const p = this.book[id];
    if (!p) return 0;
    if (board === 'endless') return p.endless ?? 0;
    return board === 'weekly' && p.weekly?.day === day ? p.weekly.score : 0;
  }

  /** Books a run of `wave` climbed in `week` for `id`. @param {string} id @param {string} week @param {number} wave @param {number} now */
  record(id, week, wave, now) {
    const p = (this.book[id] ??= { at: now });
    p.at = now;
    p.endless = Math.max(p.endless ?? 0, wave);
    if (!p.weekly || week > p.weekly.day) p.weekly = { day: week, score: wave };
    else if (week === p.weekly.day) p.weekly.score = Math.max(p.weekly.score, wave);
    this.write();
  }

  /** The entries already on the boards when proofs began stand as proven: they were posted
   *  before any game could send a proof. Empty boards leave no book behind (nothing to stand).
   *  @param {Record<BoardId, BoardEntry[]>} boards @param {number} now */
  seed(boards, now) {
    for (const e of boards.endless) (this.book[e.id] ??= { at: now }).endless = e.score;
    for (const e of boards.weekly) {
      const p = (this.book[e.id] ??= { at: now });
      if (e.day && (!p.weekly || e.day > p.weekly.day)) p.weekly = { day: e.day, score: e.score };
    }
    this.fresh = false;
    const n = Object.keys(this.book).length;
    if (!n) return;
    this.write();
    this.log(`collector: proofs began; ${n} copies on the boards stand as proven`);
  }

  /** Drops the records not added to for KEEP_MONTHS (as the entries go). @param {number} now */
  prune(now) {
    const cutoff = new Date(now);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - KEEP_MONTHS);
    const old = Object.keys(this.book).filter((id) => !(this.book[id].at >= cutoff.getTime()));
    for (const id of old) delete this.book[id];
    if (old.length) this.write();
    return old.length;
  }

  write() {
    writeFileSync(`${this.path}.tmp`, JSON.stringify(this.book));
    renameSync(`${this.path}.tmp`, this.path);
  }
}

/**
 * What POST /p takes: the copy's id, secret and platform (as POST /l), the Monday of the week the
 * run was climbed in (not a later one than the server's), the save the run was set up from and
 * the replay; null when it is not that. The replay's own shape is the sim's to check.
 * @param {unknown} body @param {number} now
 * @returns {(Omit<Job, 'at'> & { token: string, key: string }) | null}
 */
export function cleanProof(body, now) {
  const post = cleanPost(body);
  if (!post || !isObject(body)) return null;
  const { week, save, replay } = body;
  if (typeof week !== 'string' || !DAY.test(week) || Number.isNaN(Date.parse(week)) || mondayOf(week) !== week) return null;
  if (week > ([...datesAt(now).weekly].sort().at(-1) ?? '')) return null;
  if (typeof save !== 'string' || save.length > MAX_SAVE || !isObject(replay)) return null;
  if (!Number.isSafeInteger(replay.seed) || !Number.isSafeInteger(replay.hash)) return null;
  try {
    if (!isObject(JSON.parse(save))) return null;
  } catch {
    return null;
  }
  const key = `${(Number(replay.hash) >>> 0).toString(16)}${(Number(replay.seed) >>> 0).toString(16)}`;
  return { ...post, week, save, replay, key };
}

export class ProofDesk {
  /**
   * @param {string} dir where proofs wait (<data>/proofs)
   * @param {{ book: ProofBook, boards: { post: (id: string, save: string, now: number, platform?: string) => string },
   *   vault: { copyOf: (id: string, token: string) => unknown, heldOf: (id: string) => string | null },
   *   check?: (job: Job & { served?: unknown[] }) => Promise<Verdict>, served?: () => unknown[],
   *   log?: (line: string) => void, now?: () => number }} deps
   */
  constructor(dir, { book, boards, vault, check = checkRun, served = () => [], log = console.log, now = Date.now }) {
    this.dir = dir;
    this.book = book;
    this.boards = boards;
    this.vault = vault;
    this.check = check;
    /** The overrides a board run may have been on (remoteConfig.mjs served()). */
    this.served = served;
    this.log = log;
    this.now = now;
    /** Where duels' verdicts go (collector.mjs sets it). @type {DuelDesk | null} */
    this.duels = null;
    /** Why the checks cannot run here (no sim bundle), or null while they can. @type {string | null} */
    this.down = null;
    this.busy = false;
    /** @type {{ file: string, job: Job, source?: string }[]} */
    this.queue = [];
    /** @type {Set<string>} */
    this.seen = new Set();
    /** Settles when the queue is next empty or stuck (the tests wait on it). @type {Promise<void>} */
    this.idle = Promise.resolve();
    /** @type {(() => void) | null} */
    this.wake = null;
    mkdirSync(dir, { recursive: true });
    this.load();
    this.pump();
  }

  /** The proofs a restart left waiting, the oldest first; any past WAIT_MS go. */
  load() {
    const cutoff = this.now() - WAIT_MS;
    for (const name of readdirSync(this.dir).filter((f) => f.endsWith('.json')).sort()) {
      const file = join(this.dir, name);
      try {
        const job = JSON.parse(String(readFileSync(file)));
        if (isObject(job) && Number(job.at) >= cutoff) {
          this.queue.push({ file, job: /** @type {Job} */ (job) });
          this.seen.add(name);
          continue;
        }
      } catch {
        // half a file: it goes
      }
      this.unlink(file);
    }
    this.queue.sort((a, b) => a.job.at - b.job.at);
  }

  /** POST /p: 202 queued (or already), 400 not a proof, 404 no such copy (or not this secret),
   *  429 too many waiting for this copy or from this address, 503 the checks down or the queue full.
   *  @param {string} text @param {string} [from] the sender's address @returns {number} */
  take(text, from) {
    const now = this.now();
    let proof = null;
    try {
      proof = cleanProof(JSON.parse(text), now);
    } catch {
      // not JSON
    }
    if (!proof) return 400;
    if (!this.vault.copyOf(proof.id, proof.token)) return 404;
    const job = { id: proof.id, platform: proof.platform, week: proof.week, save: proof.save, replay: proof.replay, at: now };
    return this.enqueue(`${proof.id}-${proof.key}.json`, job, from);
  }

  /** Queues `job` as the file `name`: 202 queued (or already), 429 too many for its copy or from its
   *  address `from`, 503 the checks down or the queue full. The duels queue theirs here.
   *  @param {string} name @param {Job} job @param {string} [from] @returns {number} */
  enqueue(name, job, from) {
    if (this.down) return 503;
    if (this.seen.has(name)) return 202;
    if (this.queue.filter((q) => q.job.id === job.id).length >= PER_ID) return 429;
    const source = from ? subscriberOf(from) : undefined;
    if (source && this.queue.filter((q) => q.source === source).length >= PER_SOURCE) return 429;
    if (this.queue.length >= MAX_QUEUE) return 503;
    const file = join(this.dir, name);
    writeFileSync(`${file}.tmp`, JSON.stringify(job));
    renameSync(`${file}.tmp`, file);
    this.queue.push({ file, job, ...(source && { source }) });
    this.remember(name);
    this.pump();
    return 202;
  }

  /** @param {string} name */
  remember(name) {
    this.seen.add(name);
    if (this.seen.size > SEEN) this.seen.delete(/** @type {string} */ (this.seen.values().next().value));
  }

  /** Plays the next proof when none is playing. */
  pump() {
    if (this.busy || this.down) return;
    const next = this.queue[0];
    if (!next) {
      this.wake?.();
      this.wake = null;
      return;
    }
    if (!this.wake) this.idle = new Promise((resolve) => (this.wake = resolve));
    this.busy = true;
    this.check({ ...next.job, served: this.served() })
      .catch((err) => /** @type {Verdict} */ ({ ok: false, why: `check failed: ${err}` }))
      .then((v) => this.settle(next, v))
      .catch((err) => this.stop(`a verdict could not be booked: ${err}`))
      .finally(() => {
        this.busy = false;
        this.pump();
      });
  }

  /** Holds the queue (the proofs stay on disk) until the hourly tick tries again. @param {string} why */
  stop(why) {
    this.down = why;
    this.log(`collector: proofs cannot be checked: ${why}`);
    this.wake?.();
    this.wake = null;
  }

  /** The hourly tick: proofs past WAIT_MS go, and checks that were down are tried again (once an
   *  hour, so a sim that stays missing costs one failed check an hour). @param {number} now */
  tick(now) {
    for (const q of this.queue.filter((x) => now - x.job.at > WAIT_MS)) {
      this.queue.splice(this.queue.indexOf(q), 1);
      this.unlink(q.file);
    }
    if (!this.down) return;
    this.log(`collector: trying the proofs again (down since: ${this.down})`);
    this.down = null;
    this.pump();
  }

  /** Books one verdict: a proof's wave, or the rejection logged; the copy's scores posted again
   *  either way. The proof leaves the queue and the disk only once its verdict is booked. The checks
   *  down keep the proof waiting. @param {{ file: string, job: Job }} q @param {Verdict} v */
  settle(q, v) {
    const { job } = q;
    if ('down' in v) return this.stop(v.down);
    const now = this.now();
    if (job.kind === 'duel') this.duels?.settled(job, v);
    else if (v.ok) {
      this.book.record(job.id, job.week, v.wave, now);
      this.log(`collector: proof of ${job.id.slice(0, 6)} holds: wave ${v.wave} in week ${job.week}`);
    } else this.reject(job, v.why, now);
    // by itself, not the head: the hourly tick may have dropped proofs meanwhile
    const at = this.queue.indexOf(q);
    if (at >= 0) this.queue.splice(at, 1);
    this.unlink(q.file);
    if (job.kind === 'duel') return;
    const save = this.vault.heldOf(job.id);
    if (save) this.boards.post(job.id, save, now, job.platform);
  }

  /** @param {Job} job @param {string} why @param {number} now */
  reject(job, why, now) {
    this.log(`collector: proof of ${job.id.slice(0, 6)} rejected (${why})`);
    const path = join(this.dir, 'rejected.ndjson');
    let size = 0;
    try {
      size = statSync(path).size;
    } catch {
      // none yet
    }
    const r = /** @type {Record<string, unknown>} */ (job.replay);
    const line = { at: now, id: job.id, platform: job.platform, week: job.week, why, seed: r.seed, hash: r.hash, ticks: r.ticks };
    if (size < MAX_LOG) appendFileSync(path, JSON.stringify(line) + '\n');
  }

  /** @param {string} file */
  unlink(file) {
    try {
      unlinkSync(file);
    } catch {
      // gone already
    }
  }
}
