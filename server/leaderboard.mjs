// The leaderboards the collector keeps (POST /l and GET /l, server/collector.mjs): the ones the
// game shows where the host has none of its own (web, CrazyGames, iOS), and on every host the
// record of all scores, Playgama's too (it shows Bridge's boards, which hold its own players only),
// as a backup and for analysis. Each entry keeps the platform it was last posted from, so a board
// reads per platform or across all of them. A player is their
// save copy (server/saveVault.mjs): POST /l names the copy's id and brings its secret, and the
// scores are read from the copy the server already holds, never taken from the request, so a
// player cannot post a number their own save does not back. A save that could not have been
// played (more stars than battles, a wave no run reaches) posts nothing.
//
// The daily challenge's board ranks one day's furthest wave (the save's challenge.best on
// challenge.date); a later day's post starts the entry over. The weekly board ranks the tower's
// furthest floor under the week's rule (alchemy.week.best in the week starting alchemy.week.id),
// the same way by week. A save's day or week counts only when it is the server's (UTC) today or a
// day either side of it (a player's local date, any time zone), or that week; any other date is
// not ranked, so a save dated far ahead cannot own a board. A board read without a day shows the
// server's today (or this week). A rebrewed save starts the campaign over (cleared back to 0): its stars
// and its tower stand on the furthest it ever cleared (alchemy.rebrew.peak).
//
// A save is the player's own file, so a made-up one can still look playable. Each entry's score may
// rise only so fast (RISE): a bucket of rise that refills by the hour, spent by each higher post,
// so a forged save climbs at a player's pace at most instead of jumping to the top; a higher
// claim is ranked at what the bucket allows and the rest waits for later posts. A new id, or a
// new day or week, starts with a full bucket. On the endless and weekly boards the top rows take
// only a score a replay proved (server/boardTrust.mjs, server/proofDesk.mjs): an unproven claim
// stays below them, and a proven one goes up at once. A stars jump the save's runs cannot explain
// is held, the entry left as it was (held.json beside the boards).
//
// One `<board>.json` per board in `<data>/boards`: each entry the copy's id, its score, when it
// first reached it and when it was last posted. The boards show a short tag hashed from the id,
// never the id; an entry not posted for KEEP_MONTHS goes (public/privacy.html §8).

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capClaim, openTo, PROVED, starsHeld } from './boardTrust.mjs';

export const KEEP_MONTHS = 14;
/** BALANCE.meta.stageCount and BALANCE.endless.unlock (src/sim/balance.json; leaderboard tests check). */
export const STAGES = 50;
export const ENDLESS_UNLOCK = 10;
/** Enemy hit points grow 3% a wave: wave 500 is a million times wave 1, past any real run. */
export const ENDLESS_MAX = 500;
/** Entries a board keeps; the lowest go past it. */
export const MAX_ENTRIES = 10_000;
/** Rows GET /l hands out at most. */
export const MAX_ROWS = 50;
/** A POST /l body: an id and a secret. */
export const MAX_POST = 1024;

/** @typedef {'endless' | 'stars' | 'daily_challenge' | 'weekly'} BoardId */
/** @typedef {'daily_challenge' | 'weekly'} DatedId */
/** One row of a board as GET /l hands it out. @typedef {{ rank: number, tag: string, score: number, me?: boolean }} BoardRow */
/**
 * A board as GET /l hands it out; `day` is the day (or the week's Monday) a daily or weekly board was read for.
 * @typedef {{ board: BoardId, total: number, rows: BoardRow[], me: BoardRow | null, day?: string }} BoardPage
 */
/** @typedef {{ board: BoardId, n: number, me: string | null, platform: string | null, day: string | null }} BoardQuery */
/**
 * One ranked player as a board file keeps them; `room` is the rise left in its bucket when it was posted (RISE), `runs`
 * the save's battles when it was (the stars board).
 * @typedef {{ id: string, score: number, reached: number, at: number, room?: number, platform?: string, day?: string, runs?: number }} BoardEntry
 */

/** @type {readonly BoardId[]} */
export const BOARDS = ['endless', 'stars', 'daily_challenge', 'weekly'];

/**
 * How fast each board's score may rise: `burst` at once (a full bucket), `hour` more each hour.
 * A battle earns 3 stars at most and takes over a minute; an endless or challenge run or a tower
 * climb adds a few dozen waves in a quarter of an hour at best. Generous for play, slow for forgery.
 * @type {Record<BoardId, { burst: number, hour: number }>}
 */
export const RISE = {
  endless: { burst: 100, hour: 300 },
  stars: { burst: 60, hour: 180 },
  daily_challenge: { burst: 100, hour: 300 },
  weekly: { burst: 100, hour: 300 },
};
const HOUR = 3_600_000;
/** The boards that rank one day's (or week's) score, and start over on the next. @type {readonly BoardId[]} */
const DATED = ['daily_challenge', 'weekly'];

/** A platform as the game names itself (Platform.name: web, crazygames, ios, playgama). */
const PLATFORM = /^[a-z][a-z0-9_]{1,23}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const DAY_MS = 86_400_000;
/** The UTC calendar date of `ms`. @param {number} ms */
export const utcDay = (ms) => new Date(ms).toISOString().slice(0, 10);
/** The Monday (UTC date) of the week `day` falls in, as the game names a week (src/sim/week.ts). @param {string} day */
export function mondayOf(day) {
  const ms = Date.parse(`${day}T00:00:00Z`);
  return utcDay(ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY_MS);
}
/** The days (daily board) and weeks (weekly board) a post at `now` may stand on: the server's
 *  today and a day either side, so every time zone's today is in. @param {number} now */
export function datesAt(now) {
  const days = [now - DAY_MS, now, now + DAY_MS].map(utcDay);
  return { daily_challenge: new Set(days), weekly: new Set(days.map(mondayOf)) };
}
/** The day or week a board read without one shows: the server's today, or this week. @param {BoardId} board @param {number} now */
const todayOf = (board, now) => (board === 'weekly' ? mondayOf(utcDay(now)) : utcDay(now));

const ID = /^[0-9a-f]{24}$/;
const TOKEN = /^[0-9a-f]{32}$/;
/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** The short name a board shows for a copy's id. @param {string} id */
export const tagOf = (id) => createHash('sha256').update(`board:${id}`).digest('hex').slice(0, 6).toUpperCase();

/** `v` (any JSON from a save) when it is a whole number from 0 to `max`, else null. @param {any} v @param {number} max @returns {number | null} */
const count = (v, max) => (Number.isSafeInteger(v) && v >= 0 && v <= max ? v : null);

/** Stars per stage, STAGES of them at most, each 0 to 3; null when it is not that. @param {unknown} v @returns {number[] | null} */
function starList(v) {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > STAGES || !v.every((s) => count(s, 3) !== null)) return null;
  return v;
}

/** The daily challenge's best wave and its day; a 0 score without a day it can stand on. @param {{ best?: unknown, date?: unknown } | undefined} c */
function dailyOf(c) {
  const best = count(c?.best ?? 0, ENDLESS_MAX);
  if (best === null) return null;
  return typeof c?.date === 'string' && DAY.test(c.date) ? { score: best, day: c.date } : { score: 0, day: '' };
}

/** The week's tower best and the Monday that names the week. @param {{ best?: unknown, id?: unknown } | undefined} w */
function weekOf(w) {
  const best = count(w?.best ?? 0, ENDLESS_MAX);
  if (best === null) return null;
  return typeof w?.id === 'string' && DAY.test(w.id) ? { score: best, day: w.id } : { score: 0, day: '' };
}

/**
 * A save's scores, { endless, stars, daily_challenge, weekly, days: { daily_challenge, weekly }, runs },
 * or null when the save could not have been played: stars on a stage not cleared, more stars than battles,
 * an endless wave before endless opens or past any run.
 * @param {string} saveText
 */
export function scoresOf(saveText) {
  let save;
  try {
    save = JSON.parse(saveText);
  } catch {
    return null;
  }
  if (!save || typeof save !== 'object') return null;
  const runs = count(save.runs ?? 0, Number.MAX_SAFE_INTEGER);
  const cleared = count(save.cleared ?? 0, STAGES);
  const peak = count(save.alchemy?.rebrew?.peak ?? 0, STAGES);
  const week = weekOf(save.alchemy?.week);
  const en = save.endless ?? {};
  const best = count(en.best ?? 0, ENDLESS_MAX);
  const endlessRuns = count(en.runs ?? 0, Number.MAX_SAFE_INTEGER);
  const normal = starList(save.stars?.normal);
  const hard = starList(save.stars?.hard);
  const daily = dailyOf(save.challenge);
  if (!daily || !week || peak === null || runs === null || cleared === null || best === null || endlessRuns === null || !normal || !hard) return null;
  const reach = Math.max(cleared, peak);
  // every stage cleared took a battle of its own (an endless run quit midway is not in runs)
  if (reach > runs) return null;
  if (normal.some((s, i) => s > 0 && i >= reach) || hard.some((s, i) => s > 0 && normal[i] === 0)) return null;
  const stars = [...normal, ...hard].reduce((a, b) => a + b, 0);
  if (stars > 3 * runs) return null;
  if ((best > 0 || week.score > 0) && (reach < ENDLESS_UNLOCK || endlessRuns === 0)) return null;
  if (week.score > best) return null;
  return { endless: best, stars, daily_challenge: daily.score, weekly: week.score, days: { daily_challenge: daily.day, weekly: week.day }, runs };
}

/** What the collector takes of a posted body: the copy's id and secret and the platform it came
 *  from ('' when it named none it could); null when it is not that.
 *  @param {unknown} body @returns {{ id: string, token: string, platform: string } | null} */
export function cleanPost(body) {
  if (!isObject(body)) return null;
  if (typeof body.id !== 'string' || !ID.test(body.id) || typeof body.token !== 'string' || !TOKEN.test(body.token)) return null;
  return { id: body.id, token: body.token, platform: typeof body.platform === 'string' && PLATFORM.test(body.platform) ? body.platform : '' };
}

/** GET /l's query: the board, how many rows, whose rank to add, and the platform and (daily
 *  board) day to read it for; null without a known board. @param {string} url @returns {BoardQuery | null} */
export function boardQuery(url) {
  const q = new URL(url, 'http://x').searchParams;
  const board = /** @type {BoardId} */ (q.get('board'));
  if (!BOARDS.includes(board)) return null;
  const n = Number(q.get('n') ?? 10);
  const me = q.get('me');
  const platform = q.get('platform');
  const day = q.get('day');
  return {
    board,
    n: Number.isInteger(n) ? Math.min(MAX_ROWS, Math.max(1, n)) : 10,
    me: me && ID.test(me) ? me : null,
    platform: platform && PLATFORM.test(platform) ? platform : null,
    day: day && DAY.test(day) ? day : null,
  };
}

/**
 * The score `claim` is ranked at on `board` over the entry `was` (null: a new one, or a new day),
 * and the rise left in its bucket: the bucket refills RISE.hour an hour up to RISE.burst, and a
 * rise spends it. A lower claim (an older save restored) is taken as it is.
 * @param {BoardId} board @param {{ score: number, at: number, room?: number } | null} was @param {number} claim @param {number} now
 */
export function rise(board, was, claim, now) {
  const { burst, hour } = RISE[board];
  const base = was ? was.score : 0;
  const left = was
    ? Math.min(burst, (Number.isFinite(was.room) ? /** @type {number} */ (was.room) : burst) + (hour * Math.max(0, now - was.at)) / HOUR)
    : burst;
  if (claim <= base) return { score: claim, room: left };
  const up = Math.min(claim - base, Math.floor(left));
  return { score: base + up, room: left - up };
}

/** Higher scores first, then whoever reached theirs first. @param {BoardEntry} a @param {BoardEntry} b */
const order = (a, b) => b.score - a.score || a.reached - b.reached;
/** What of an entry a board shows or ranks by: all but when it was posted and its bucket. @param {BoardEntry} e */
const ranks = (e) => JSON.stringify([e.id, e.score, e.reached, e.platform ?? '', e.day ?? '', e.runs ?? 0]);
/** Held stars posts held.json keeps, the latest per id; the oldest go past it. */
export const MAX_HELD = 1000;

/** The best score a replay proved for `id` on `board` (on a dated one, for `day`), 0 for none.
 *  @typedef {(id: string, board: BoardId, day: string) => number} Proven */

export class Leaderboards {
  /** `proven` (the collector's proof desk) puts the endless and weekly boards' top rows behind
   *  replays; without it (tests, restore) a claim is ranked as the bucket allows.
   *  @param {string} dir @param {(line: string) => void} [log] @param {{ proven?: Proven }} [trust] */
  constructor(dir, log = console.log, { proven } = {}) {
    this.dir = dir;
    this.log = log;
    this.proven = proven;
    mkdirSync(dir, { recursive: true });
    this.boards = /** @type {Record<BoardId, BoardEntry[]>} */ (Object.fromEntries(BOARDS.map((b) => [b, this.read(b)])));
    /** Boards with posts not yet written: only their times moved (flush()). @type {Set<BoardId>} */
    this.dirty = new Set();
  }

  /**
   * Posts the scores of `save` (the copy's save text) for the copy `id` at `now` from `platform`
   * ('' for none named): 'posted', or
   * 'implausible' when the save could not have been played. A score of 0 is not ranked; a lower
   * score than the entry's replaces it (a save restored from an older copy), and only a higher one
   * moves when it was reached; on the daily and weekly boards a new day or week starts the entry
   * over, and a day or week other than the server's (datesAt) leaves that board's entry as it is.
   * @param {string} id @param {string} save @param {number} now @returns {'posted' | 'implausible'}
   */
  post(id, save, now, platform = '') {
    const scores = scoresOf(save);
    if (!scores) return 'implausible';
    const dates = datesAt(now);
    for (const board of BOARDS) {
      const list = this.boards[board];
      const daily = DATED.includes(board);
      const day = daily ? scores.days[/** @type {DatedId} */ (board)] : '';
      if (day && !dates[/** @type {DatedId} */ (board)].has(day)) continue;
      const i = list.findIndex((e) => e.id === id);
      const was = i >= 0 ? list[i] : null;
      const same = was && (!daily || was.day === day) ? was : null;
      if (board === 'stars') {
        const held = starsHeld(same, scores.stars, scores.runs, now);
        if (held) {
          this.hold(id, { why: held, at: now, was: same?.score ?? 0, claim: scores.stars, runs: scores.runs });
          continue;
        }
      }
      const { score, room } = this.ranked(board, same, scores[board], { id, day, platform, now });
      if (i >= 0) list.splice(i, 1);
      const reached = same && same.score >= score ? same.reached : now;
      const runs = board === 'stars' ? { runs: scores.runs } : {};
      const entry = { id, score, reached, at: now, room, ...(platform ? { platform } : {}), ...(daily ? { day } : {}), ...runs };
      if (score > 0) list.push(entry);
      list.sort(order);
      if (list.length > MAX_ENTRIES) list.length = MAX_ENTRIES;
      // a post that only moves when it was posted (and its bucket) waits for flush(): the file is
      // rewritten when a row changes, not on every post
      if (was && score > 0 && ranks(was) === ranks(entry)) this.dirty.add(board);
      else if (was || score > 0) this.write(board);
    }
    return 'posted';
  }

  /** Writes the boards whose posts only moved their times (post()); the hourly chore. */
  flush() {
    for (const board of this.dirty) this.write(board);
  }

  /** The score and bucket `claim` is ranked at on `board` over the entry `was`: the bucket's rise
   *  (RISE), and on a proved board no higher than a proof or the open rows allow, a proven score at
   *  once. @param {BoardId} board @param {BoardEntry | null} was @param {number} claim
   *  @param {{ id: string, day: string, platform: string, now: number }} at */
  ranked(board, was, claim, { id, day, platform, now }) {
    if (!this.proven || !PROVED.includes(board)) return rise(board, was, claim, now);
    const capped = capClaim(claim, this.proven(id, board, day), openTo(this.boards[board], id, { day, platform }));
    if (!capped.proven || capped.score <= (was?.score ?? 0)) return rise(board, was, capped.score, now);
    return { score: capped.score, room: rise(board, was, 0, now).room };
  }

  /** Logs a held stars post and keeps it in held.json, the latest per id.
   *  @param {string} id @param {{ why: string, at: number, was: number, claim: number, runs: number }} what */
  hold(id, what) {
    this.log(`collector: stars post of ${id.slice(0, 6)} held (${what.why}): ${what.was} -> ${what.claim} at ${what.runs} runs`);
    const path = join(this.dir, 'held.json');
    /** @type {Record<string, typeof what>} */
    let held = {};
    try {
      held = JSON.parse(String(readFileSync(path)));
    } catch {
      // none held yet
    }
    delete held[id];
    held[id] = what;
    const ids = Object.keys(held);
    for (const old of ids.slice(0, Math.max(0, ids.length - MAX_HELD))) delete held[old];
    writeFileSync(`${path}.tmp`, JSON.stringify(held));
    renameSync(`${path}.tmp`, path);
  }

  /** The top `n` rows of `board` and, when `me` is on it, their row too: only `platform`'s
   *  entries when one is named, and on the daily and weekly boards only `day`'s (by default the
   *  server's today at `now`, or this week). Ties share a rank.
   *  @param {BoardId} board @param {number} n @param {string | null} [me]
   *  @param {{ platform?: string | null, day?: string | null, now?: number }} [only] @returns {BoardPage} */
  top(board, n, me = null, { platform = null, day = null, now = Date.now() } = {}) {
    const all = this.boards[board];
    const on = DATED.includes(board) ? (day ?? todayOf(board, now)) : null;
    const list = all.filter((e) => (!platform || e.platform === platform) && (on === null || e.day === on));
    /** @type {BoardRow[]} */
    const rows = [];
    let mine = null;
    let rank = 0;
    list.forEach((e, i) => {
      if (i === 0 || e.score !== list[i - 1].score) rank = i + 1;
      const row = { rank, tag: tagOf(e.id), score: e.score };
      if (i < n) rows.push(me === e.id ? { ...row, me: true } : row);
      if (me === e.id) mine = row;
    });
    return { board, total: list.length, rows, me: mine, ...(on !== null ? { day: on } : {}) };
  }

  /** Drops the entries not posted for KEEP_MONTHS; how many went. @param {number} now */
  prune(now) {
    const cutoff = new Date(now);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - KEEP_MONTHS);
    let n = 0;
    for (const board of BOARDS) {
      const list = this.boards[board];
      const kept = list.filter((e) => e.at >= cutoff.getTime());
      if (kept.length === list.length) continue;
      n += list.length - kept.length;
      this.boards[board] = kept;
      this.write(board);
    }
    if (n) this.log(`collector: dropped ${n} leaderboard entr(ies) older than ${KEEP_MONTHS} months`);
    return n;
  }

  /** @param {BoardId} board @returns {BoardEntry[]} */
  read(board) {
    try {
      const doc = JSON.parse(String(readFileSync(join(this.dir, `${board}.json`))));
      /** @param {any} e an entry as the file has it */
      const ok = (e) => e && ID.test(e.id) && Number.isSafeInteger(e.score) && e.score > 0 && Number.isFinite(e.reached) && Number.isFinite(e.at);
      return Array.isArray(doc.entries) ? doc.entries.filter(ok).sort(order) : [];
    } catch {
      return [];
    }
  }

  /** Written aside and renamed, so a reader never sees half a file. @param {BoardId} board */
  write(board) {
    this.dirty.delete(board);
    const path = join(this.dir, `${board}.json`);
    writeFileSync(`${path}.tmp`, JSON.stringify({ entries: this.boards[board] }));
    renameSync(`${path}.tmp`, path);
  }
}
