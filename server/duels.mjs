// POST /d: friend duels. A player who ended a tower run sends it to 1-5 friends; each plays the
// same seed under the same week's rule and remote overrides with their own save, once, within
// OPEN_MS; the deeper run wins (the longer one on the same wave; the same both: a draw). Every
// run is played again on the server first (proofDesk.mjs, kind 'duel'): a friend sees a duel only
// once its run holds, and an answer counts only once it holds. A run the server's sim cannot play
// (another REPLAY_VERSION, the hours a release is half installed) waits, tried again each hour,
// and after WAIT_MS stands as the client said, marked unverified. Ops:
//
//   send    {to: [tag], week, save, replay, wave, ticks}: a duel to those friends
//   inbox   the duels sent and received, with each side's state
//   answer  {cid, save, replay, wave, ticks}: a received duel played
//
// A duel's file, <data>/social/duels/<cid>.json, holds no replay or save: those wait in the proof
// queue (or <data>/social/held/ while they wait for the sim) and go once checked. The file goes
// KEEP_MS after the duel closed; a win counts on the winner's record (socialStore.mjs).

import { randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tagOf } from './leaderboard.mjs';
import { cleanProof, WAIT_MS } from './proofDesk.mjs';
import { friendByTag } from './friends.mjs';

/** How long a friend has to answer. */
export const OPEN_MS = 7 * 86_400_000;
/** How long a closed duel's result stays. */
export const KEEP_MS = 30 * 86_400_000;
/** Duels a player may send a day. */
export const SENDS = 10;
/** Friends one duel goes to, at most. */
export const MAX_TO = 5;
/** How often a run waiting for the sim is tried again. */
export const RETRY_MS = 3600_000;

const CID = /^[0-9a-f]{12}$/;

/** @typedef {import('./socialStore.mjs').SocialStore} SocialStore */
/** @typedef {import('./socialStore.mjs').Person} Person */
/** @typedef {import('./proofDesk.mjs').Job} Job */
/** @typedef {import('./proofCheck.mjs').Verdict} Verdict */
/** A side's run: 'proving' in the queue, 'held' waiting for the sim, 'ok' proven, 'bad' not, 'unverified' as claimed.
 *  @typedef {'open' | 'proving' | 'held' | 'ok' | 'bad' | 'unverified'} State */
/** A side of a duel; `won` once both runs stand: 1 the challenger's better, -1 this side's, 0 a draw.
 *  @typedef {{ id: string, state: State, wave: number, ticks: number, at: number, won?: number }} Side */
/** @typedef {{ cid: string, at: number, week: string, seed: number, remote: unknown, version: number, expires: number,
 *   a: Side, to: Side[] }} Duel */
/** @typedef {{ status: number, doc?: unknown }} Answer */

/** Whose run is better: 1 `a`'s, -1 `b`'s, 0 the same. @param {{ wave: number, ticks: number }} a @param {{ wave: number, ticks: number }} b */
export const compare = (a, b) => Math.sign(a.wave - b.wave) || Math.sign(a.ticks - b.ticks);

/** The queue's file for a duel run tried at `at`: the desk takes a name once, so each try has its own. @param {Job} job @param {number} at */
const fileOf = (job, at) => `${job.id}-d${job.cid}${at.toString(36)}.json`;

/** Whether a side's run stands (proven, or past waiting). @param {Side} s */
const stands = (s) => s.state === 'ok' || s.state === 'unverified';

/** A side's state as of `now`: a run still in the queue (or dropped from it by a restart) past WAIT_MS stands as claimed.
 *  @param {Side} s @param {number} now @returns {State} */
export const stateOf = (s, now) => ((s.state === 'proving' || s.state === 'held') && now - s.at > WAIT_MS ? 'unverified' : s.state);

/** The claim a body makes of its run. @param {Record<string, unknown>} b */
const claimOf = (b) => (Number.isSafeInteger(b.wave) && Number.isSafeInteger(b.ticks) && Number(b.wave) >= 0 && Number(b.ticks) >= 0 ?
  { wave: Number(b.wave), ticks: Number(b.ticks) } : null);

export class Duels {
  /**
   * @param {string} dir <data>/social
   * @param {{ store: SocialStore, vault: { copyOf: (id: string, token: string) => unknown },
   *   desk: { enqueue: (name: string, job: Job, from?: string) => number }, now?: () => number, log?: (line: string) => void }} deps
   */
  constructor(dir, { store, vault, desk, now = Date.now, log = console.log }) {
    this.dir = join(dir, 'duels');
    this.held = join(dir, 'held');
    this.store = store;
    this.vault = vault;
    this.desk = desk;
    this.now = now;
    this.log = log;
    mkdirSync(this.dir, { recursive: true });
    mkdirSync(this.held, { recursive: true });
  }

  /** @param {string} cid @returns {Duel | null} */
  get(cid) {
    if (!CID.test(cid)) return null;
    try {
      return JSON.parse(String(readFileSync(join(this.dir, `${cid}.json`))));
    } catch {
      return null;
    }
  }

  /** @param {Duel} d */
  put(d) {
    const path = join(this.dir, `${d.cid}.json`);
    writeFileSync(`${path}.tmp`, JSON.stringify(d));
    renameSync(`${path}.tmp`, path);
  }

  /** POST /d from the address `from` (its proofs count against that source's queue, proofDesk.mjs).
   *  @param {string} text @param {string} [from] @returns {Answer} */
  answer(text, from) {
    let b = null;
    try {
      b = JSON.parse(text);
    } catch {
      // not JSON
    }
    if (!b || typeof b !== 'object' || typeof b.id !== 'string' || typeof b.token !== 'string') return { status: 400 };
    if (!this.vault.copyOf(b.id, b.token)) return { status: 404 };
    const now = this.now();
    if (b.op === 'inbox') return { status: 200, doc: this.inbox(b.id, now) };
    if (b.op === 'send') return this.send(b, now, from);
    if (b.op === 'answer') return this.play(b, now, from);
    return { status: 400 };
  }

  /** @param {Record<string, any>} b @param {number} now @param {string} [from] @returns {Answer} */
  send(b, now, from) {
    const proof = cleanProof(b, now);
    const claim = claimOf(b);
    if (!proof || !claim || !Array.isArray(b.to) || !b.to.length || b.to.length > MAX_TO) return { status: 400 };
    const p = this.store.get(proof.id);
    if (!p) return { status: 404 };
    const to = [...new Set(b.to.map((t) => (typeof t === 'string' ? friendByTag(p, t) : null)))];
    if (to.some((t) => !t)) return { status: 409, doc: { why: 'not friends' } };
    const replay = /** @type {Record<string, any>} */ (proof.replay);
    if (!Number.isSafeInteger(replay.version) || !replay.setup || typeof replay.setup !== 'object') return { status: 400 };
    if (!this.store.spend(p, 'send', SENDS, now)) {
      this.store.put(p, now);
      return { status: 429 };
    }
    const cid = randomBytes(6).toString('hex');
    /** @type {Duel} */
    const d = { cid, at: now, week: proof.week, seed: replay.seed, remote: replay.setup.remote ?? null, version: replay.version, expires: now + OPEN_MS,
      a: { id: p.id, state: 'proving', ...claim, at: now }, to: /** @type {string[]} */ (to).map((id) => ({ id, state: 'open', wave: 0, ticks: 0, at: 0 })) };
    this.put(d);
    p.duels.push(cid);
    this.store.put(p, now);
    for (const id of /** @type {string[]} */ (to)) this.listOn(id, cid);
    const job = { id: p.id, platform: proof.platform, week: proof.week, save: proof.save, replay: proof.replay, at: now };
    this.queue(d, d.a, { ...job, kind: 'duel', cid, side: p.id }, from);
    return { status: 202, doc: { cid } };
  }

  /** Lists `cid` on the record of `id` (written as it is: no request of theirs). @param {string} id @param {string} cid */
  listOn(id, cid) {
    const other = this.store.get(id);
    if (!other) return;
    other.duels.push(cid);
    this.store.put(other, other.seen);
  }

  /** @param {Record<string, any>} b @param {number} now @param {string} [from] @returns {Answer} */
  play(b, now, from) {
    const d = typeof b.cid === 'string' ? this.get(b.cid) : null;
    if (!d) return { status: 404 };
    const side = d.to.find((s) => s.id === b.id);
    if (!side) return { status: 404 };
    if (side.state !== 'open') return { status: 409, doc: { why: 'answered' } };
    if (now > d.expires) return { status: 409, doc: { why: 'expired' } };
    if (!stands({ ...d.a, state: stateOf(d.a, now) })) return { status: 409, doc: { why: 'not open' } };
    const proof = cleanProof({ ...b, week: d.week }, now);
    const claim = claimOf(b);
    if (!proof || !claim) return { status: 400 };
    const replay = /** @type {Record<string, any>} */ (proof.replay);
    if (replay.version !== d.version) return { status: 409, doc: { why: 'version' } };
    if (replay.seed !== d.seed) return { status: 400 };
    Object.assign(side, { state: 'proving', ...claim, at: now });
    this.put(d);
    this.queue(d, side, { id: b.id, platform: proof.platform, week: d.week, save: proof.save, replay: proof.replay, at: now, kind: 'duel', cid: d.cid,
      side: b.id, want: { seed: d.seed, remote: d.remote } }, from);
    return { status: 202 };
  }

  /** Queues a side's run; one the desk cannot take now (or not from `from`) waits with the held ones.
   *  @param {Duel} d @param {Side} side @param {Job} job @param {string} [from] */
  queue(d, side, job, from) {
    if (this.desk.enqueue(fileOf(job, job.at), job, from) === 202) return;
    this.hold(job);
    side.state = 'held';
    this.put(d);
  }

  /** @param {Job} job */
  hold(job) {
    const path = join(this.held, `${job.cid}-${job.id}.json`);
    writeFileSync(`${path}.tmp`, JSON.stringify(job));
    renameSync(`${path}.tmp`, path);
  }

  /** A duel run's verdict (proofDesk.mjs). @param {Job} job @param {Verdict} v */
  settled(job, v) {
    const d = this.get(job.cid ?? '');
    const side = d && (d.a.id === job.side ? d.a : d.to.find((s) => s.id === job.side));
    if (!d || !side) return;
    if ('down' in v) return;
    if (v.ok) Object.assign(side, { state: 'ok', wave: v.wave, ticks: v.ticks });
    else if (v.why.startsWith('version')) {
      // the server's sim is not the run's: it waits for the release, as claimed after WAIT_MS
      this.hold(job);
      side.state = 'held';
    } else {
      side.state = 'bad';
      this.log(`collector: duel run of ${job.id.slice(0, 6)} rejected (${v.why})`);
    }
    this.score(d, this.now());
    this.put(d);
  }

  /** Counts the wins of a duel whose sides now stand (once each). @param {Duel} d @param {number} now */
  score(d, now) {
    const a = { ...d.a, state: stateOf(d.a, now) };
    if (!stands(a)) return;
    for (const s of d.to) {
      if (s.won !== undefined || !stands({ ...s, state: stateOf(s, now) })) continue;
      const c = compare(a, s);
      s.won = c;
      const winner = c > 0 ? d.a.id : c < 0 ? s.id : null;
      const rec = winner ? this.store.get(winner) : null;
      if (rec) {
        rec.wins++;
        this.store.put(rec, rec.seen);
      }
    }
  }

  /** What the panel shows of the duels of `id`: those sent, and those received whose challenger's run stands. @param {string} id @param {number} now */
  inbox(id, now) {
    const p = this.store.get(id);
    if (!p) return { duels: [] };
    const nameOf = (/** @type {string} */ who) => this.store.get(who)?.name ?? null;
    /** @param {Side} s */
    const view = (s) => {
      const state = stateOf(s, now);
      return { tag: tagOf(s.id), name: nameOf(s.id), state, ...(state === 'open' ? {} : { wave: s.wave, ticks: s.ticks }) };
    };
    const duels = [];
    for (const cid of [...p.duels].reverse()) {
      const d = this.get(cid);
      if (!d) continue;
      const mine = d.a.id === id;
      const a = view(d.a);
      if (!mine && a.state !== 'ok' && a.state !== 'unverified') continue;
      const rows = (mine ? d.to : d.to.filter((s) => s.id === id)).map((s) => {
        const row = view(s);
        return row.state === 'open' && now > d.expires ? { ...row, state: 'expired' } : row;
      });
      duels.push({ cid, mine, week: d.week, seed: d.seed, remote: d.remote, version: d.version, expires: d.expires, a, to: rows });
    }
    return { duels, wins: p.wins };
  }

  /** Each hour: runs held for the sim tried again (or, past WAIT_MS, left standing as claimed), late
   *  wins counted, and duels closed KEEP_MS ago dropped. @param {number} now */
  tick(now) {
    for (const f of readdirSync(this.held).filter((n) => n.endsWith('.json'))) {
      const path = join(this.held, f);
      let job = null;
      try {
        job = /** @type {Job} */ (JSON.parse(String(readFileSync(path))));
      } catch {
        // half a file: it goes
      }
      const d = job ? this.get(job.cid ?? '') : null;
      const side = d && job && (d.a.id === job.side ? d.a : d.to.find((s) => s.id === job.side));
      if (!job || !d || !side || now - job.at > WAIT_MS || this.desk.enqueue(fileOf(job, now), job) === 202) {
        if (d && side && side.state === 'held' && job && now - job.at <= WAIT_MS) side.state = 'proving';
        if (d) this.put(d);
        this.unlink(path);
      }
    }
    for (const f of readdirSync(this.dir).filter((n) => n.endsWith('.json'))) {
      const d = this.get(f.slice(0, -5));
      if (!d || now > d.expires + KEEP_MS) {
        this.unlink(join(this.dir, f));
        continue;
      }
      const before = JSON.stringify(d);
      this.score(d, now);
      if (JSON.stringify(d) !== before) this.put(d);
    }
  }

  /** @param {string} path */
  unlink(path) {
    try {
      unlinkSync(path);
    } catch {
      // gone already
    }
  }
}
