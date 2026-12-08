// The NDJSON files POST /e and GET /b append to (server/collector.mjs). With a directory (the
// container's COLLECTOR_DIR) there is one file per UTC day, <dir>/events-YYYY-MM-DD.ndjson, and the
// day files older than KEEP_MONTHS go (public/privacy.html §8), checked once per UTC day. Without
// one, everything goes to a single file. A file stops growing at maxFile and all day files together
// at maxTotal, so a flood can fill neither the day nor the disk; what does not fit is dropped and
// said once. A write that fails throws, and the collector answers 503.

import { appendFileSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

/** A day's file stops growing past this. */
export const MAX_FILE = 512 * 1024 * 1024;
/** All day files together stop growing past this: about a year of a busy game's events. */
export const MAX_TOTAL = 8 * 1024 ** 3;
/** Day files are kept this many months (privacy policy §8). */
export const KEEP_MONTHS = 14;

const DAY_FILE = /^events-(\d{4}-\d{2}-\d{2})\.ndjson$/;
/** @param {number} now */
const dayOf = (now) => new Date(now).toISOString().slice(0, 10);

/** @param {string} file */
function sizeOf(file) {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
}

export class EventFiles {
  /**
   * `dir` for day files, else everything in `single`.
   * @param {string | undefined} dir @param {string} single
   * @param {{ maxFile?: number, maxTotal?: number, log?: (line: string) => void }} [o]
   */
  constructor(dir, single, { maxFile = MAX_FILE, maxTotal = MAX_TOTAL, log = console.log } = {}) {
    this.dir = dir;
    this.single = single;
    this.maxFile = maxFile;
    this.maxTotal = maxTotal;
    this.log = log;
    this.prunedOn = '';
    /** The file a "full" line was last logged for, so it is said once. */
    this.fullFile = '';
    this.total = this.recount();
  }

  /** @param {number} now */
  fileFor(now) {
    return this.dir ? join(this.dir, `events-${dayOf(now)}.ndjson`) : this.single;
  }

  /** The bytes of all day files (of the single file without a directory). */
  recount() {
    if (!this.dir) return sizeOf(this.single);
    let n = 0;
    for (const name of readdirSync(this.dir)) if (DAY_FILE.test(name)) n += sizeOf(join(this.dir, name));
    return n;
  }

  /** Deletes the day files from before the retention window, once per UTC day, and counts the rest. @param {number} now */
  prune(now) {
    const today = dayOf(now);
    if (!this.dir || today === this.prunedOn) return;
    this.prunedOn = today;
    const cutoff = new Date(now);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - KEEP_MONTHS);
    const oldest = dayOf(cutoff.getTime());
    for (const name of readdirSync(this.dir)) {
      const day = DAY_FILE.exec(name)?.[1];
      if (!day || day >= oldest) continue;
      try {
        unlinkSync(join(this.dir, name));
        this.log(`collector: deleted ${name} (older than ${KEEP_MONTHS} months)`);
      } catch (err) {
        this.log(`collector: could not delete ${name}: ${err}`);
      }
    }
    this.total = this.recount();
  }

  /**
   * Appends `text` to the file for `now`: 'kept', or 'full' when it is dropped. Throws when the write fails.
   * @param {number} now @param {string} text @returns {'kept' | 'full'}
   */
  append(now, text) {
    const file = this.fileFor(now);
    const over = sizeOf(file) >= this.maxFile
      ? `${file} reached ${this.maxFile} bytes`
      : this.total + Buffer.byteLength(text) > this.maxTotal ? `the event files reached ${this.maxTotal} bytes together` : '';
    if (over) {
      if (this.fullFile !== file) {
        this.fullFile = file;
        this.log(`collector: ${over}, dropping events`);
      }
      return 'full';
    }
    appendFileSync(file, text);
    this.total += Buffer.byteLength(text);
    return 'kept';
  }
}
