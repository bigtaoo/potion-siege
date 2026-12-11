// The nightly backup (the `backup` service in docker-compose.yml, ps-backup on the box). At 03:00
// UTC, and at its start when that night's pass has not run, it
//   1. gzips each finished day's events file (`events-YYYY-MM-DD.ndjson.gz`) that /backups lacks,
//   2. writes a snapshot of the save copies and the leaderboards (`state-YYYY-MM-DD.ndjson.gz`:
//      one `{"path":"saves/<f>","mtime":…,"body":"…"}` line per file, then `{"end":true,"files":n}`
//      so a cut-off copy shows),
//   3. sends every file of the last KEEP_DAYS days the bucket lacks off-site (Cloudflare R2,
//      server/s3.mjs) under `potion-siege/`, and deletes there and here what is older,
//   4. writes /backups/status.json, which `node backup.mjs --check` (the healthcheck) reads.
// The replays are not backed up: they live 15 days and can go. server/restore.mjs takes a
// snapshot back into an empty folder; server/README.md "Backups" says how to drill it.
//
//   node backup.mjs            the service: one pass when due, then every night at 03:00 UTC
//   node backup.mjs --once     one pass now; exits 1 when it did not all go well
//   node backup.mjs --check    exits 0 while the last pass is under 26 h old and went well

import { createReadStream, createWriteStream, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import { Bucket, bucketFromEnv } from './s3.mjs';

/** @typedef {{ list(prefix: string): Promise<{ key: string, size: number }[]>, put(key: string, file: string): Promise<void>,
 *    get(key: string, file: string): Promise<void>, delete(key: string): Promise<void> }} Store */
/** @typedef {{ at: number, day: string, ok: boolean, offsite: string, events: string[], state: string | null,
 *    files: number, uploaded: string[], deleted: string[], errors: string[] }} Status */

export const KEEP_DAYS = 30;
export const PREFIX = 'potion-siege/';
/** The pass runs at this UTC hour. */
export const AT_HOUR = 3;
/** The healthcheck fails once the last pass is older than this. */
export const STALE_MS = 26 * 3600_000;
const DAY_MS = 86_400_000;
/** The backed-up files' names, with the day they belong to. */
export const BACKUP_NAME = /^(events|state)-(\d{4}-\d{2}-\d{2})\.ndjson\.gz$/;
/** The names of the files a snapshot takes from saves/, boards/ and iap/ (no folder, no temp file). */
export const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.json$/;
export const STATE_DIRS = /** @type {const} */ (['saves', 'boards', 'iap']);

/** @param {number} ms */
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/** The day `days` before `day`. @param {string} day @param {number} days */
export const daysBefore = (day, days) => dayOf(Date.parse(`${day}T00:00:00Z`) - days * DAY_MS);

/** The latest pass time at or before `now`, and the next one after it. @param {number} now */
export function slots(now) {
  const today = Date.parse(`${dayOf(now)}T00:00:00Z`) + AT_HOUR * 3600_000;
  const last = today <= now ? today : today - DAY_MS;
  return { last, next: last + DAY_MS };
}

/** Writes `make(part)` to `<file>.part`, then moves it in place, so a cut-off write leaves no file.
 *  @param {string} file @param {(part: string) => Promise<void>} make */
async function atomically(file, make) {
  const part = `${file}.part`;
  try {
    await make(part);
    renameSync(part, file);
  } finally {
    rmSync(part, { force: true });
  }
}

/** Gzips each finished day's events file of the last KEEP_DAYS days that `backupDir` lacks.
 *  @param {string} dataDir @param {string} backupDir @param {string} today @param {number} [keep] */
export async function gzipEvents(dataDir, backupDir, today, keep = KEEP_DAYS) {
  const from = daysBefore(today, keep);
  const have = new Set(readdirSync(backupDir));
  const done = [];
  for (const f of readdirSync(dataDir).sort()) {
    const day = /^events-(\d{4}-\d{2}-\d{2})\.ndjson$/.exec(f)?.[1];
    if (!day || day >= today || day < from || have.has(`${f}.gz`)) continue;
    const out = join(backupDir, `${f}.gz`);
    await atomically(out, (part) => pipeline(createReadStream(join(dataDir, f)), createGzip(), createWriteStream(part)));
    done.push(`${f}.gz`);
  }
  return done;
}

/** The snapshot's lines: one per save copy and board file, then the end line.
 *  @param {string} dataDir @param {{ files: number }} count */
export function* stateLines(dataDir, count) {
  for (const dir of STATE_DIRS) {
    let names;
    try {
      names = readdirSync(join(dataDir, dir)).sort();
    } catch {
      continue; // not made yet: nothing posted there
    }
    for (const name of names) {
      if (!FILE_NAME.test(name)) continue;
      const path = join(dataDir, dir, name);
      let st, body;
      try {
        st = statSync(path);
        if (!st.isFile()) continue;
        body = readFileSync(path, 'utf8');
      } catch {
        continue; // deleted (pruned) between the listing and the read
      }
      count.files++;
      yield `${JSON.stringify({ path: `${dir}/${name}`, mtime: st.mtimeMs, body })}\n`;
    }
  }
  yield `${JSON.stringify({ end: true, files: count.files })}\n`;
}

/** Writes `state-<day>.ndjson.gz` from the save copies and boards; its name and file count.
 *  @param {string} dataDir @param {string} backupDir @param {string} day */
export async function snapshot(dataDir, backupDir, day) {
  const name = `state-${day}.ndjson.gz`;
  const count = { files: 0 };
  await atomically(join(backupDir, name), (part) => pipeline(Readable.from(stateLines(dataDir, count)), createGzip(), createWriteStream(part)));
  return { name, files: count.files };
}

/** Backed-up files of `names` that belong to a day before the window that ends `today`.
 *  @param {string[]} names @param {string} today @param {number} keep */
export function expired(names, today, keep) {
  const from = daysBefore(today, keep);
  return names.filter((n) => {
    const day = BACKUP_NAME.exec(n)?.[2];
    return day !== undefined && day < from;
  });
}

/** Deletes the backups here that are past the window, and parts a broken pass left.
 *  @param {string} backupDir @param {string} today @param {number} keep */
export function pruneLocal(backupDir, today, keep = KEEP_DAYS) {
  const names = readdirSync(backupDir);
  const gone = [...expired(names, today, keep), ...names.filter((n) => n.endsWith('.part'))];
  for (const n of gone) rmSync(join(backupDir, n), { force: true });
  return gone;
}

/** Sends the backups here the bucket lacks (or holds at another size), and today's snapshot always
 *  (a second pass the same day rewrites it, maybe at the same size; past days' files never change),
 *  then deletes there what is past the window.
 *  @param {Store} store @param {string} backupDir @param {string} today @param {number} [keep] */
export async function offsite(store, backupDir, today, keep = KEEP_DAYS) {
  const remote = new Map((await store.list(PREFIX)).map((o) => [o.key.slice(PREFIX.length), o.size]));
  const uploaded = [];
  const local = readdirSync(backupDir).filter((n) => BACKUP_NAME.test(n) && !expired([n], today, keep).length).sort();
  for (const n of local) {
    const file = join(backupDir, n);
    if (n !== `state-${today}.ndjson.gz` && remote.get(n) === statSync(file).size) continue;
    await store.put(PREFIX + n, file);
    uploaded.push(n);
  }
  const deleted = expired([...remote.keys()], today, keep);
  for (const n of deleted) await store.delete(PREFIX + n);
  return { uploaded, deleted };
}

/** @param {unknown} err */
const message = (err) => (err instanceof Error ? err.message : String(err));

/** One night's pass; what it did, also written to <backupDir>/status.json. A step that fails is
 *  logged and the others still run, so a broken snapshot does not keep the events from going out.
 *  @param {{ dataDir: string, backupDir: string, store: Store | null, now: number, keep?: number, log?: (line: string) => void }} o */
export async function pass({ dataDir, backupDir, store, now, keep = KEEP_DAYS, log = console.log }) {
  const today = dayOf(now);
  /** @type {Status} */
  const status = { at: now, day: today, ok: true, offsite: 'off', events: [], state: null, files: 0, uploaded: [], deleted: [], errors: [] };
  /** @param {string} step @param {unknown} err */
  const fail = (step, err) => {
    status.ok = false;
    status.errors.push(`${step}: ${message(err)}`);
    log(`backup: ${step} failed: ${message(err)}`);
  };
  mkdirSync(backupDir, { recursive: true });
  try {
    status.events = await gzipEvents(dataDir, backupDir, today, keep);
  } catch (err) {
    fail('events', err);
  }
  try {
    const s = await snapshot(dataDir, backupDir, today);
    status.state = s.name;
    status.files = s.files;
  } catch (err) {
    fail('snapshot', err);
  }
  try {
    pruneLocal(backupDir, today, keep);
  } catch (err) {
    fail('prune', err);
  }
  if (!store) {
    status.ok = false;
    log('backup: no off-site bucket (PS_R2_* in .env, server/README.md "Backups"); the copies stay on this disk only');
  } else {
    try {
      Object.assign(status, await offsite(store, backupDir, today, keep));
      status.offsite = 'ok';
    } catch (err) {
      status.offsite = `failed: ${message(err)}`;
      fail('offsite', err);
    }
  }
  writeFileSync(join(backupDir, 'status.json'), `${JSON.stringify(status)}\n`);
  const sent = status.offsite === 'ok' ? `, ${status.uploaded.length} sent off-site, ${status.deleted.length} deleted there` : '';
  log(`backup ${today}: ${status.events.length} event days, ${status.files} save and board files${sent}${status.ok ? '' : ' (not all went well)'}`);
  return status;
}

/** The last pass's status, or null. @param {string} backupDir @returns {Status | null} */
export function readStatus(backupDir) {
  try {
    return JSON.parse(readFileSync(join(backupDir, 'status.json'), 'utf8'));
  } catch {
    return null;
  }
}

/** Whether the healthcheck passes: the last pass is recent, went well and reached the bucket.
 *  @param {Status | null} status @param {number} now */
export function healthy(status, now) {
  return !!status && now - status.at < STALE_MS && status.ok && status.offsite === 'ok';
}

/** Sleeps until the time `at`, and again when a timer wakes a little early (Node's can, by a
 *  millisecond), so the pass after it starts at `at`, not just before, and runs once.
 *  @param {number} at @param {() => number} [now] @param {(ms: number) => Promise<unknown>} [sleep] */
export async function sleepUntil(at, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms))) {
  for (let left = at - now(); left > 0; left = at - now()) await sleep(left);
}

/** Whether a pass is due at `now`: none has run since the last 03:00. @param {Status | null} status @param {number} now */
export function due(status, now) {
  return !status || status.at < slots(now).last;
}

async function main() {
  const dataDir = process.env.COLLECTOR_DIR ?? '/data';
  const backupDir = process.env.BACKUP_DIR ?? '/backups';
  const keep = Number(process.env.PS_BACKUP_DAYS) || KEEP_DAYS;
  const cfg = bucketFromEnv(process.env);
  const store = cfg ? new Bucket(cfg) : null;
  if (process.argv.includes('--check')) process.exit(healthy(readStatus(backupDir), Date.now()) ? 0 : 1);
  const run = () => pass({ dataDir, backupDir, store, now: Date.now(), keep });
  if (process.argv.includes('--once')) process.exit((await run()).ok ? 0 : 1);
  const where = cfg ? `${cfg.endpoint.replace(/^https?:\/\//, '')}/${cfg.bucket}` : 'off';
  console.log(`backup: every night at 0${AT_HOUR}:00 UTC, kept ${keep} days, off-site ${where}`);
  if (due(readStatus(backupDir), Date.now())) await run();
  for (;;) {
    await sleepUntil(slots(Date.now()).next);
    await run();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
