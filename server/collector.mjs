// Minimal telemetry collector: accepts POSTed JSON arrays of events and appends them to NDJSON,
// one event per line. No dependencies; runs locally and, in server/, on the VPS behind a
// Cloudflare Tunnel at https://ps.gamestao.com/e.
//
//   node server/collector.mjs [port] [file]      (defaults: 8787, telemetry/events.ndjson)
//   build with VITE_ANALYTICS_URL=http://host:8787/e
//   npm run report -- telemetry/events.ndjson
//
// With COLLECTOR_DIR set (the container does) it writes one file per UTC day instead,
// <dir>/events-YYYY-MM-DD.ndjson, and deletes the day files older than 14 months (the period
// public/privacy.html §8 promises), checked on the first request of each UTC day, so the
// container's healthcheck alone keeps it going (server/eventFiles.mjs, which also caps a day's
// file and all of them together: COLLECTOR_EVENT_BYTES). GET /health answers 200 while the
// directory is writable with MIN_FREE left on its disk, 503 otherwise, so the healthcheck sees a
// full disk.
//
// A request that throws is answered 503 and logged; nothing a request does takes the process
// down (an error thrown outside a request is logged too, and the collector goes on). A write that
// fails is a 503, so the game keeps what it sent and tries again later.
//
// GET /b?h=<host>&s=<step>&b=<build>[&ms=<n>][&n=0|1][&r=<source>] counts an anonymous load
// checkpoint, no id: `open_*` from the page's inline script before anything else downloads
// (scripts/openBeacon.mjs), `loaded_*` once the first battle frame is up (app.ts). `n` says
// whether it is a new player's launch, `r` is the acquisition source tag or referrer host. It
// lands in the same file as {name: 'beacon', step, host, build, ms, new, src, country}.
//
// POST /e keeps only what the privacy policy (§2) lists: events with a name the game sends
// (EVENTS) and TrackedEvent's fields (src/analytics/analytics.ts), each of its type, with props
// of the shapes Props allows. Unknown keys are dropped, strings lose their control characters and
// stop at 200 characters (the feedback line's own limit), and an event still over 4 KB is dropped.
// Each line, events and checkpoints alike, gets the `country` Cloudflare puts the request in
// (collectorLimits.mjs countryOf), never the address.
//
// POST /r keeps one battle's replay, sent by the game only while the player shares statistics
// (src/analytics/replayUpload.ts), in <dir>/replays for 15 days (server/replayShelf.mjs);
// `npm run replays` plays them again. POST /s keeps a player's save copy and POST /s/get hands a
// signed-in account's back to the device it is bound to (server/saveVault.mjs). POST /l puts a save copy's scores on the leaderboards and
// GET /l?board=<endless|stars> reads one (server/leaderboard.mjs); POST /p brings the replay that proves a tower run's score
// for the endless and weekly boards' top rows (server/proofDesk.mjs). POST /f answers the friends panel (codes, adds, the list:
// server/friends.mjs) and POST /d friend duels (server/duels.mjs), all under <dir>/social.
// POST /iap keeps a web purchase with its host's proof (server/iap.mjs, <dir>/iap); a copy whose
// purchase did not check out posts no scores. Every route but /health is charged to a per-address budget
// before its body is read (server/collectorLimits.mjs). GET /c serves the signed remote config table
// from <dir>/remote.json (server/remoteConfig.mjs).

import { accessSync, constants, mkdirSync, statfsSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { addressOf, BodyGate, countryOf, declared, Limits, MAX_BODY, MAX_REPLAY, rateOf, readBody, STATUS } from './collectorLimits.mjs';
import { cleanReplay, MAX_BYTES, ReplayShelf } from './replayShelf.mjs';
import { cleanRead, cleanSave, SaveVault } from './saveVault.mjs';
import { CG_GAME_ID, CgTokens } from './cgToken.mjs';
import { boardQuery, cleanPost, Leaderboards, MAX_POST } from './leaderboard.mjs';
import { EventFiles } from './eventFiles.mjs';
import { CONFIG_FILE, RemoteConfig } from './remoteConfig.mjs';
import { BUCKETS } from './remoteKeys.mjs';
import { ProofBook, ProofDesk } from './proofDesk.mjs';
import { SocialStore } from './socialStore.mjs';
import { Friends, MAX_FRIEND_POST } from './friends.mjs';
import { Duels } from './duels.mjs';
import { IapLedger } from './iap.mjs';
import { Hourly } from './hourly.mjs';

/** @typedef {import('node:http').IncomingMessage} Req */
/** @typedef {import('node:http').ServerResponse} Res */

// PORT=0 asks the system for a free port (the tests that start a real collector)
const port = process.env.PORT ? Number(process.env.PORT) : Number(process.argv[2]) || 8787;
const dir = process.env.COLLECTOR_DIR;
const single = process.argv[3] || 'telemetry/events.ndjson';
/** One stored line, at most. */
const MAX_EVENT = 4096;
/** Any string in an event's props, at most. */
const MAX_TEXT = 200;
/** Free disk below this and /health answers 503. */
const MIN_FREE = 256 * 1024 * 1024;
mkdirSync(dir ?? dirname(single), { recursive: true });

/** Bytes from the environment, or undefined for the module's default. @param {string} name */
const bytesOf = (name) => Number(process.env[name]) || undefined;
const eventFiles = new EventFiles(dir, single, { maxTotal: bytesOf('COLLECTOR_EVENT_BYTES') });
eventFiles.prune(Date.now());

const shelf = new ReplayShelf(join(dir ?? dirname(single), 'replays'), bytesOf('COLLECTOR_REPLAY_BYTES') || MAX_BYTES);
const vault = new SaveVault(join(dir ?? dirname(single), 'saves'), console.log, bytesOf('COLLECTOR_SAVE_BYTES'));
// COLLECTOR_CG_GAME_ID stands in for CG_GAME_ID (the tests)
const cgTokens = new CgTokens({ gameId: process.env.COLLECTOR_CG_GAME_ID || CG_GAME_ID });
const boards = new Leaderboards(join(dir ?? dirname(single), 'boards'), console.log, { proven: (id, board, day) => book.proven(id, board, day) });
const book = new ProofBook(join(dir ?? dirname(single), 'boards'));
if (book.fresh) book.seed(boards.boards, Date.now());
const remote = new RemoteConfig(join(dir ?? dirname(single), CONFIG_FILE));
// a board run's overrides are checked against what the tables this server hands out set (proofDesk.mjs);
// exported for the tests, which wait on its `idle`
export const desk = new ProofDesk(join(dir ?? dirname(single), 'proofs'), { book, boards, vault, served: () => remote.served() });
const social = new SocialStore(join(dir ?? dirname(single), 'social'), { heldAt: (id) => vault.heldAt(id) });
const friends = new Friends({ store: social, vault });
const duels = new Duels(join(dir ?? dirname(single), 'social'), { store: social, vault, desk });
desk.duels = duels;
const iap = new IapLedger(join(dir ?? dirname(single), 'iap'), vault);
/** Drops the replays past their days and the save copies and board entries past their months,
 *  writes the boards' last posts and tries held proofs again: once an hour, off the requests. */
new Hourly([
  ['replays', (now) => shelf.prune(now)],
  ['saves', (now) => vault.prune(now)],
  ['purchases', () => iap.prune()],
  ['boards', (now) => boards.prune(now)],
  ['board posts', () => boards.flush()],
  ['proofs', (now) => book.prune(now)],
  ['social', (now) => social.prune(now)],
  // the desk first: a proof check down an hour is tried again before the duels' held runs queue
  ['proof desk', (now) => desk.tick(now)],
  ['duels', (now) => duels.tick(now)],
]).start();

/** @type {(string | null)[]} */
const BEACONS = ['open_desktop', 'open_touch', 'loaded_desktop', 'loaded_touch'];
// playgama sends only `loaded_*` (its build has no inline `open_*`, vite.playgama.config.js)
/** @type {(string | null)[]} */
const HOSTS = ['crazygames', 'web', 'ios', 'android', 'playgama', 'yandex'];

/**
 * The line a checkpoint request writes, or null when it is not one.
 * @param {string} url @param {number} received @param {string | undefined} country @returns {Record<string, unknown> | null}
 */
function beaconLine(url, received, country) {
  const q = new URL(url, 'http://x').searchParams;
  const step = q.get('s');
  const host = q.get('h');
  const build = q.get('b') ?? '';
  if (!BEACONS.includes(step) || !HOSTS.includes(host) || !/^[\w.+-]{1,40}$/.test(build)) return null;
  const ms = q.has('ms') ? Number(q.get('ms')) : NaN;
  /** @type {Record<string, unknown>} */
  const line = { name: 'beacon', step, host, build, ts: received, received };
  if (Number.isInteger(ms) && ms >= 0 && ms < 3_600_000) line.ms = ms;
  const n = q.get('n');
  if (n === '0' || n === '1') line.new = n === '1';
  const src = q.get('r');
  if (src && /^[a-z0-9._-]{1,40}$/.test(src)) line.src = src;
  if (country) line.country = country;
  return line;
}

// Every event name the game sends (server/test/collectorSchema.test.ts checks); first_star<n>
// is the one family. tutorial_assist is only sent by builds from before the tutorial held the
// battle (2026-10-25); kept so their cached pages still land.
const EVENTS = new Set([
  'ad_challenge', 'ad_midgame', 'ad_offer', 'ad_paced', 'ad_result', 'ad_shop', 'alive', 'anomaly', 'battle_start_tap',
  'cast', 'chest_open', 'challenge_end', 'challenge_start', 'crystals', 'daily_claim', 'dialog', 'duel_answer', 'duel_send', 'endless_end', 'endless_start',
  'event_buy', 'event_end', 'event_open', 'event_run',
  'feedback', 'feedback_shown', 'feedback_skip', 'first_input', 'friend_add', 'guide_step', 'idle_hint', 'first_merge', 'first_summon', 'first_ultimate',
  'first_upgrade', 'first_win', 'hint_upgrade_button', 'hint_upgrade_done', 'hint_upgrade_tab', 'home_view', 'iap',
  'language', 'lineup', 'meta_buy', 'pass_claim', 'perf', 'privacy', 'result_action', 'result_shown', 'run_end', 'run_hidden',
  'run_quit', 'run_start', 'session_end', 'session_start', 'share', 'skill_pick', 'stars', 'rebrew', 'stuck_exit', 'talent', 'tutorial_assist', 'tutorial_end',
  'tutorial_step', 'viewport', 'wave_start', 'rune', 'rune_op',
]);
/** @param {unknown} n @returns {n is string} */
const knownName = (n) => typeof n === 'string' && (EVENTS.has(n) || /^first_star\d$/.test(n));

// C0 and C1 controls and the two JSON-legal line breaks a log viewer would split on
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;
const CONTROLS = new RegExp(CONTROL.source, 'g');
/** @param {string} s */
const text = (s) => s.replace(CONTROLS, ' ').slice(0, MAX_TEXT);
/** @param {unknown} v */
const id = (v) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);
/** @param {number} max */
const short = (max) => (/** @type {unknown} */ v) => typeof v === 'string' && v.length <= max && !CONTROL.test(v);
/** @param {unknown} v @returns {v is number} */
const number = (v) => typeof v === 'number' && Number.isFinite(v);
/** TrackedEvent's fields besides name and props, with the check each must pass. @type {Record<string, (v: unknown) => boolean>} */
const FIELDS = {
  uid: id,
  sid: id,
  ts: number,
  day: Number.isInteger,
  session: Number.isInteger,
  build: short(40),
  platform: short(20),
  src: short(64),
  // the remote config bucket and the table (and bucket range) in effect: src/remote/
  bucket: (v) => Number.isInteger(v) && Number(v) >= 0 && Number(v) < BUCKETS,
  cfg: short(48),
};
const PROP_KEY = /^[A-Za-z_][A-Za-z0-9_]{0,39}$/;
const MAX_PROPS = 64;
const MAX_LIST = 50;

/** A props value the way Props allows it, cleaned, or undefined to drop it. @param {unknown} v @returns {unknown} */
function propValue(v) {
  if (v === null || typeof v === 'boolean' || number(v)) return v;
  if (typeof v === 'string') return text(v);
  if (!Array.isArray(v) || v.length > MAX_LIST) return undefined;
  if (v.every((x) => typeof x === 'string')) return v.map(text);
  if (v.every(number)) return v;
  return undefined;
}

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * The line to store for one posted event, or null to drop it.
 * @param {unknown} e @param {number} received @param {string} [country] @returns {string | null}
 */
export function cleanEvent(e, received, country) {
  if (!isObject(e) || !knownName(e.name) || !id(e.uid)) return null;
  /** @type {Record<string, unknown>} */
  const out = { name: e.name };
  for (const [k, ok] of Object.entries(FIELDS)) {
    if (e[k] === undefined) continue;
    if (!ok(e[k])) return null;
    out[k] = e[k];
  }
  if (e.props !== undefined) {
    if (!isObject(e.props)) return null;
    /** @type {Record<string, unknown>} */
    const props = {};
    let n = 0;
    for (const [k, v] of Object.entries(e.props)) {
      if (n >= MAX_PROPS) break;
      const clean = PROP_KEY.test(k) ? propValue(v) : undefined;
      if (clean === undefined) continue;
      props[k] = clean;
      n++;
    }
    out.props = props;
  }
  out.received = received;
  if (country) out.country = country;
  const line = JSON.stringify(out);
  return line.length <= MAX_EVENT ? line : null;
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
/** A refusal that leaves the client's body unread: the connection goes with it.
 *  @param {Res} res @param {number} status @param {Record<string, string>} [extra] */
const refuse = (res, status, extra = {}) => res.writeHead(status, { ...cors, ...extra, Connection: 'close' }).end();

const limits = new Limits();
const bigReads = new BodyGate();

/** Whether the collector can keep what it is sent: its directory writable, with room on the disk. */
function healthy() {
  const target = dir ?? dirname(single);
  try {
    accessSync(target, constants.W_OK);
    const fs = statfsSync(target);
    return fs.bavail * fs.bsize >= MIN_FREE;
  } catch {
    return false;
  }
}

/** POST /e: an array of events, each kept as one line of the day's file (400 when it is not an
 *  array; a write that fails throws, and the request is answered 503). @param {string} text @param {Res} res @param {string | undefined} country */
function events(text, res, country) {
  let list = null;
  try {
    list = JSON.parse(text);
  } catch {
    // not JSON
  }
  if (!Array.isArray(list)) return res.writeHead(400, cors).end();
  const received = Date.now();
  const lines = list.map((e) => cleanEvent(e, received, country)).filter(Boolean);
  if (lines.length) eventFiles.append(received, lines.join('\n') + '\n');
  res.writeHead(204, cors).end();
}

/** POST /r: one battle's replay, kept on the shelf. @param {string} text @param {Res} res */
function replay(text, res) {
  let doc = null;
  try {
    doc = cleanReplay(JSON.parse(text), Date.now());
  } catch {
    // not JSON
  }
  if (!doc) return res.writeHead(400, cors).end();
  try {
    shelf.put(doc);
  } catch (err) {
    console.log(`collector: could not keep a replay: ${err}`);
    return res.writeHead(503, cors).end();
  }
  res.writeHead(204, cors).end();
}

/** @template T @param {string} text @param {(body: unknown) => T} clean @returns {T | null} */
const parsed = (text, clean) => {
  try {
    return clean(JSON.parse(text));
  } catch {
    return null; // not JSON
  }
};

/** Whether a request's CrazyGames token (if it brought one) proves its account: a promise when
 *  it brought one, so a request without stays synchronous.
 *  @template T @param {{ cg?: string, acct?: string }} doc @param {(proven: boolean) => T} then @returns {T | Promise<T>} */
const provenOf = (doc, then) => (doc.cg ? cgTokens.proves(doc.cg, doc.acct).then(then) : then(false));

/** POST /s: one save copy, kept unless its id belongs to another device (403), it is one new
 *  copy too many from its address today (429) or the saves have no room left (507). @param {string} text @param {Res} res @param {string} ip */
function saveCopy(text, res, ip) {
  const copy = parsed(text, cleanSave);
  if (!copy) return res.writeHead(400, cors).end();
  return provenOf(copy, (proven) => {
    const kept = vault.put(copy, Date.now(), ip, proven);
    res.writeHead(/** @type {Record<string, number>} */ ({ kept: 204, busy: 429, full: 507 })[kept] ?? 403, cors).end();
  });
}

/** POST /s/get: the account's save copy for the device it is bound to (or one that proves the
 *  account), else the asking device's own copy, else 204. A POST so the device's secret never
 *  sits in a URL; text/plain, so the browser sends it without a preflight. @param {string} text @param {Res} res */
function accountCopy(text, res) {
  const ask = parsed(text, cleanRead);
  if (!ask) return res.writeHead(400, cors).end();
  return provenOf(ask, (proven) => {
    const doc = vault.get(ask.acct, ask.key, proven) ?? (ask.key && vault.copyOf(ask.key.id, ask.key.token));
    // 204, not 404: a new account has no copy yet, and portal QA tools flag a 404 as a missing resource
    if (!doc) return res.writeHead(204, cors).end();
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(doc));
  });
}

/** POST /l: the scores of the copy whose secret came, read from the copy itself. @param {string} text @param {Res} res */
function boardPost(text, res) {
  let post = null;
  try {
    post = cleanPost(JSON.parse(text));
  } catch {
    // not JSON
  }
  if (!post) return res.writeHead(400, cors).end();
  const save = vault.saveOf(post.id, post.token);
  // no copy yet (it goes up a little after a change), or not this device's
  if (!save) return res.writeHead(404, cors).end();
  // a purchase of this copy's did not check out (server/iap.mjs): its scores stay off the boards
  if (iap.marked(post.id)) return res.writeHead(422, cors).end();
  try {
    return res.writeHead(boards.post(post.id, save, Date.now(), post.platform) === 'posted' ? 204 : 422, cors).end();
  } catch (err) {
    console.log(`collector: could not post scores: ${err}`);
    return res.writeHead(503, cors).end();
  }
}

/** GET /l?board=<board>[&n=<rows>][&me=<id>][&platform=<name>][&day=<date>]: the board's top rows
 *  and the asker's own, all platforms' unless one is named. @param {string} url @param {Res} res */
function boardRows(url, res) {
  const q = boardQuery(url);
  if (!q) return res.writeHead(400, cors).end();
  res.writeHead(200, { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(boards.top(q.board, q.n, q.me, q)));
}

/** Answers 503 (or drops the connection when the answer has begun) to a request whose handling threw. @param {Res} res @param {unknown} err */
function failed(res, err) {
  console.log(`collector: a request failed: ${err instanceof Error ? (err.stack ?? err.message) : err}`);
  try {
    if (!res.headersSent) res.writeHead(503, { ...cors, Connection: 'close' }).end();
    else res.destroy?.();
  } catch {
    // the connection is gone
  }
}

/** Writes a social route's answer: its status, and its JSON when it has one. @param {Res} res @param {{ status: number, doc?: unknown }} a */
function answered(res, a) {
  if (a.doc === undefined) return res.writeHead(a.status, cors).end();
  res.writeHead(a.status, { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(a.doc));
}

/** @param {Req} req @param {Res} res */
function handle(req, res) {
  const now = Date.now();
  eventFiles.prune(now);
  if (req.method === 'GET' && req.url === '/health') {
    const ok = healthy();
    return res.writeHead(ok ? 200 : 503, { 'Content-Type': 'text/plain' }).end(ok ? 'ok' : 'unhealthy');
  }
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
  const rate = rateOf(req.method, req.url);
  if (!rate) return res.writeHead(404, cors).end();
  const ip = addressOf(req);
  const length = declared(req);
  if (!limits.allow(rate, ip, length)) return refuse(res, 429);
  // GET /s?acct= handed any account's copy to whoever knew its hash; the games before POST /s/get
  // still ask, and hear that there is none
  if (rate === 'saves' && req.method === 'GET') return res.writeHead(204, cors).end();
  // a server's request always has its url (rateOf matched it)
  const url = /** @type {string} */ (req.url);
  if (rate === 'boards' && req.method === 'GET') return boardRows(url, res);
  if (rate === 'config') return remote.answer(res, cors);
  if (req.method === 'GET') {
    const line = beaconLine(url, now, countryOf(req));
    if (!line) return res.writeHead(400, cors).end();
    eventFiles.append(now, JSON.stringify(line) + '\n');
    return res.writeHead(204, cors).end();
  }
  const big = rate === 'replays' || rate === 'proofs' || rate === 'duels';
  const limit = big ? MAX_REPLAY : rate === 'boards' ? MAX_POST : rate === 'friends' ? MAX_FRIEND_POST : MAX_BODY;
  if (length > limit) return refuse(res, 413);
  if (big && !bigReads.take()) return refuse(res, 503, { 'Retry-After': '5' });
  readBody(req, { limit, over: (n) => limits.spend(rate, ip, n) }, (err, text = '') => {
    try {
      if (big) bigReads.give();
      if (err) return err in STATUS ? refuse(res, STATUS[err]) : undefined;
      let out = null;
      if (rate === 'proofs') res.writeHead(desk.take(text, ip), cors).end();
      else if (rate === 'friends' || rate === 'duels') answered(res, rate === 'friends' ? friends.answer(text, ip) : duels.answer(text, ip));
      else if (big) replay(text, res);
      else if (rate === 'saves') out = req.url === '/s/get' ? accountCopy(text, res) : saveCopy(text, res, ip);
      else if (rate === 'boards') boardPost(text, res);
      else if (rate === 'iap') out = iap.answer(text).then((a) => answered(res, a));
      else events(text, res, countryOf(req));
      // a request that checks a CrazyGames token answers later
      if (out instanceof Promise) out.catch((e) => failed(res, e));
    } catch (e) {
      failed(res, e);
    }
  });
}

// An error outside a request (a timer, a stream) is logged and the collector goes on: its state is
// files written whole and counters, and a restart would only drop the rate limits. Installed once,
// however many times the tests load this module.
const guard = /** @type {{ collectorGuarded?: boolean }} */ (globalThis);
if (!guard.collectorGuarded) {
  guard.collectorGuarded = true;
  process.on('uncaughtException', (err) => console.log(`collector: uncaught: ${err instanceof Error ? (err.stack ?? err.message) : err}`));
}

const server = createServer((req, res) => {
  try {
    handle(req, res);
  } catch (err) {
    failed(res, err);
  }
});
// a port already taken would only be logged by the guard above, and the process would end with 0 as
// if stopped on purpose: it fails instead, so the logs and any restart policy see a failure
server.on('error', (err) => {
  console.log(`collector: could not listen on :${port}: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
server.listen(port, () => {
  const at = server.address?.();
  console.log(`collector on :${at && typeof at === 'object' ? at.port : port}/e -> ${dir ? join(dir, 'events-<day>.ndjson') : single}`);
});
