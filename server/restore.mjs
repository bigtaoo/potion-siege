// Takes a snapshot of the save copies and leaderboards (`state-YYYY-MM-DD.ndjson.gz`, made by
// server/backup.mjs) back into an empty folder, then opens it the way the collector does and shows
// that a save and the boards read: the restore drill (server/README.md "Backups"). It never writes
// into the live data folder (COLLECTOR_DIR, /data): putting a restored copy live is a step by hand.
//
//   node restore.mjs <empty dir>                       the latest snapshot in the bucket (PS_R2_*)
//   node restore.mjs <empty dir> --day 2026-12-08      that day's
//   node restore.mjs <empty dir> --from /backups       from a folder of backups instead of the bucket
//
// Exits 1, saying why, when the snapshot is missing, cut off or holds no readable save or board.

import { createReadStream, existsSync, mkdirSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { createGunzip } from 'node:zlib';
import { BACKUP_NAME, FILE_NAME, PREFIX, STATE_DIRS } from './backup.mjs';
import { BOARDS, Leaderboards, scoresOf } from './leaderboard.mjs';
import { Bucket, bucketFromEnv } from './s3.mjs';
import { SaveVault } from './saveVault.mjs';

/** @typedef {import('./backup.mjs').Store} Store */

/** Whether `dir` is `live` or inside it (`live/..x` is: only a `..` step leads out).
 *  @param {string} dir @param {string} live */
export function insideOf(dir, live) {
  const rel = relative(resolve(live), resolve(dir));
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

/** The snapshot to take from `names` (backup file names): `day`'s, else the latest; null when none.
 *  @param {string[]} names @param {string | null} day */
export function pickSnapshot(names, day) {
  const states = names.filter((n) => BACKUP_NAME.exec(n)?.[1] === 'state').sort();
  if (day) return states.includes(`state-${day}.ndjson.gz`) ? `state-${day}.ndjson.gz` : null;
  return states.at(-1) ?? null;
}

/** Writes the files of the snapshot `file` into `dir`, each with its time; how many. Rejects a
 *  line that names a path outside saves/, boards/ and iap/, and a snapshot without its end line or whose
 *  end line counts other than what came.
 *  @param {string} file @param {string} dir */
export async function unpack(file, dir) {
  for (const d of STATE_DIRS) mkdirSync(join(dir, d), { recursive: true });
  const src = createReadStream(file);
  const gunzip = createGunzip();
  const lines = createInterface({ input: src.pipe(gunzip), crlfDelay: Infinity });
  try {
    return await readSnapshot(lines, dir);
  } finally {
    // A line refused part way leaves the file open: close it, so nothing reads on (and errors
    // with no one listening) after the caller has moved on, perhaps writing the same file again.
    for (const s of [src, gunzip]) s.on('error', () => {}).destroy();
    lines.close();
  }
}

/** @param {import('node:readline').Interface} lines @param {string} dir */
async function readSnapshot(lines, dir) {
  let files = 0;
  /** @type {number | null} */
  let end = null;
  for await (const line of lines) {
    if (!line) continue;
    if (end !== null) throw new Error('lines after the end line');
    const doc = JSON.parse(line);
    if (doc.end === true) {
      end = Number(doc.files);
      continue;
    }
    const [d, name, ...more] = String(doc.path).split('/');
    if (more.length || !(/** @type {readonly string[]} */ (STATE_DIRS)).includes(d) || !FILE_NAME.test(name ?? '') || typeof doc.body !== 'string') {
      throw new Error(`not a save or board file: ${String(doc.path).slice(0, 80)}`);
    }
    const path = join(dir, d, name);
    writeFileSync(path, doc.body);
    if (Number.isFinite(doc.mtime)) utimesSync(path, doc.mtime / 1000, doc.mtime / 1000);
    files++;
  }
  if (end === null) throw new Error(`cut off: no end line after ${files} files`);
  if (end !== files) throw new Error(`the end line counts ${end} files, ${files} came`);
  return files;
}

/** What the restored folder holds, read the way the collector reads it.
 *  @param {string} dir @param {number} [now] */
export function verify(dir, now = Date.now()) {
  const vault = new SaveVault(join(dir, 'saves'), () => {});
  const names = readdirSync(join(dir, 'saves'));
  const copies = names.filter((n) => FILE_NAME.test(n) && !n.startsWith('acct-')).length;
  const accts = names.filter((n) => n.startsWith('acct-') && n.endsWith('.json')).map((n) => n.slice(5, -5));
  /** @type {{ acct: string, at: number, stars: number, endless: number } | null} */
  let sample = null;
  let served = 0;
  for (const acct of accts) {
    const copy = vault.get(acct, null, true);
    const scores = copy && scoresOf(copy.save);
    if (!copy || !scores) continue;
    served++;
    if (!sample || copy.at > sample.at) sample = { acct, at: copy.at, stars: scores.stars, endless: scores.endless };
  }
  const boards = new Leaderboards(join(dir, 'boards'), () => {});
  const entries = Object.fromEntries(BOARDS.map((b) => [b, boards.boards[b].length]));
  const top = BOARDS.map((b) => boards.top(b, 1, null, { now, day: boards.boards[b][0]?.day ?? null }).rows[0]).find(Boolean) ?? null;
  return { bytes: vault.bytes, copies, accounts: accts.length, served, sample, entries, top };
}

/** Restores the snapshot (`day`'s, else the latest) from `store` or from the folder `from` into
 *  the empty folder `dir`, never into `live`; what it holds (verify).
 *  @param {{ dir: string, live: string, day?: string | null, store?: Store | null, from?: string | null, log?: (line: string) => void }} o */
export async function restore({ dir, live, day = null, store = null, from = null, log = console.log }) {
  if (insideOf(dir, live)) throw new Error(`${dir} is in the live data folder ${live}: restore into an empty folder elsewhere`);
  if (existsSync(dir) && readdirSync(dir).length) throw new Error(`${dir} is not empty`);
  mkdirSync(dir, { recursive: true });
  let file;
  let name;
  if (from) {
    name = pickSnapshot(readdirSync(from), day);
    if (!name) throw new Error(`no snapshot ${day ?? ''} in ${from}`);
    file = join(from, name);
  } else if (store) {
    const names = (await store.list(PREFIX)).map((o) => o.key.slice(PREFIX.length));
    name = pickSnapshot(names, day);
    if (!name) throw new Error(`no snapshot ${day ?? ''} in the bucket under ${PREFIX}`);
    file = join(dir, `.${name}`);
    await store.get(PREFIX + name, file);
  } else {
    throw new Error('no bucket (PS_R2_* unset) and no --from folder');
  }
  log(`restore: ${name} ${from ? `from ${from}` : 'from the bucket'} into ${dir}`);
  try {
    const files = await unpack(file, dir);
    log(`restore: ${files} files written`);
  } finally {
    if (!from) rmSync(file, { force: true });
  }
  const got = verify(dir);
  log(`restore: ${got.copies} save copies (${got.bytes} bytes), ${got.accounts} accounts, ${got.served} of them served a playable save`);
  const s = got.sample;
  if (s) log(`restore: e.g. account ${s.acct}: saved ${new Date(s.at).toISOString()}, ${s.stars} stars, endless ${s.endless}`);
  log(`restore: board entries ${BOARDS.map((b) => `${b} ${got.entries[b]}`).join(', ')}${got.top ? `; a top row ${got.top.tag} ${got.top.score}` : ''}`);
  if (!got.served) throw new Error('no account in the snapshot serves a playable save');
  if (!Object.values(got.entries).some((n) => n > 0)) throw new Error('every board in the snapshot is empty');
  return got;
}

/** @param {string[]} argv */
export function parseArgs(argv) {
  const out = { dir: '', day: /** @type {string | null} */ (null), from: /** @type {string | null} */ (null) };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--day') out.day = argv[++i] ?? '';
    else if (a === '--from') out.from = argv[++i] ?? '';
    else if (!out.dir && !a.startsWith('--')) out.dir = a;
    else throw new Error(`unknown argument ${a}`);
  }
  if (!out.dir) throw new Error('usage: node restore.mjs <empty dir> [--day YYYY-MM-DD] [--from <backups dir>]');
  if (out.day !== null && !/^\d{4}-\d{2}-\d{2}$/.test(out.day)) throw new Error(`--day wants YYYY-MM-DD, not ${out.day}`);
  if (out.from === '') throw new Error('--from wants a folder');
  return out;
}

async function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const cfg = bucketFromEnv(process.env);
    await restore({ ...args, live: process.env.COLLECTOR_DIR ?? '/data', store: cfg && !args.from ? new Bucket(cfg) : null });
  } catch (err) {
    console.error(`restore: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
