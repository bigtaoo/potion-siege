// In the main chunk: loads the live chunk (live/entry.ts) and hands it to `use` (core/lazyChunk.ts).
// A chunk that fails to load (offline, a release half out) leaves the screen as it was; on a tap
// the failure note says so (view/netNote.ts).

import { lazyChunk } from '../core/lazyChunk';

const chunk = lazyChunk(() => import('./entry'));

/** A player's tap: the chunk, else the failure note. */
export function live(use: (m: typeof import('./entry')) => unknown): void {
  chunk.use(use);
}

/** In the background (a screen coming up, a clock): the chunk, else nothing. */
export function liveQuiet(use: (m: typeof import('./entry')) => unknown): void {
  chunk.quiet(use);
}

/** The stages a save must have cleared before the home screen loads the chunk at all: the pass's
 *  UNLOCK_CLEARED (pass.json). An event that asks for fewer (server/eventKeys.mjs allows 5) still
 *  waits for this: the chunk that shows it is not loaded before (T07 spread the stage-5 unlocks). */
export const LIVE_FROM = 7;
