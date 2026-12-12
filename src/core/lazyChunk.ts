// One way to load a chunk out of the main bundle. A fetch that failed (offline, a release half out,
// an old chunk gone after a new one went up) is forgotten, so the next try fetches again, but the
// quiet tries (a prefetch, a frame loop) wait a while first: 2 s, then 4, 8, 16, 30. A player's tap
// tries at once and, when it fails, says so (onChunkFail: view/netNote.ts) instead of doing nothing.

/** A chunk fetched once it is asked for, and kept. */
export interface Chunk<T> {
  /** The module, once it has loaded. */
  readonly mod: T | null;
  /** Quiet: the module, or a rejection while a failed fetch's wait is not over. */
  load(): Promise<T>;
  /** A player's tap: `fn` with the module, else the failure note. */
  use(fn: (m: T) => unknown): void;
  /** In the background (a prefetch, a frame loop): `fn` with the module, else nothing. */
  quiet(fn: (m: T) => unknown): void;
}

/** The waits after the 1st, 2nd, … failure in a row (ms); the last one repeats. */
export const CHUNK_BACKOFF_MS = [2000, 4000, 8000, 16000, 30000] as const;

let notice: (err: unknown) => void = () => {};
let clock: () => number = () => Date.now();

/** What a failed tap shows (set at boot: view/netNote.ts). */
export function onChunkFail(fn: (err: unknown) => void): void {
  notice = fn;
}

/** The tests' clock. */
export function chunkClock(now: () => number): void {
  clock = now;
}

/** A chunk `fetch` loads: `() => import('./x')`. */
export function lazyChunk<T>(fetch: () => Promise<T>): Chunk<T> {
  let mod: T | null = null;
  let wait: Promise<T> | null = null;
  let fails = 0;
  let next = 0;
  const get = (now: boolean): Promise<T> => {
    if (mod) return Promise.resolve(mod);
    if (wait) return wait;
    if (!now && clock() < next) return Promise.reject(new Error('chunk: waiting before the next try'));
    wait = fetch().then(
      (m) => {
        mod = m;
        fails = 0;
        return m;
      },
      (err: unknown) => {
        wait = null;
        next = clock() + CHUNK_BACKOFF_MS[Math.min(fails, CHUNK_BACKOFF_MS.length - 1)]!;
        fails++;
        throw err;
      },
    );
    return wait;
  };
  return {
    get mod() {
      return mod;
    },
    load: () => get(false),
    use(fn) {
      // what `fn` throws stays quiet, as it did before this wrapper
      void get(true)
        .then(fn, (err: unknown) => notice(err))
        .catch(() => {});
    },
    quiet(fn) {
      void get(false)
        .then(fn)
        .catch(() => {});
    },
  };
}
