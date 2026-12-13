// In the main chunk: loads the social chunk (social/entry.ts) and hands it to `use` (core/lazyChunk.ts).
// A chunk that fails to load (offline, a release half out) leaves the screen as it was; on a tap
// the failure note says so (view/netNote.ts).

import { lazyChunk } from '../core/lazyChunk';

const chunk = lazyChunk(() => import('./entry'));

/** A player's tap: the chunk, else the failure note. */
export function social(use: (m: typeof import('./entry')) => unknown): void {
  chunk.use(use);
}

/** In the background (a screen coming up, a clock): the chunk, else nothing. */
export function socialQuiet(use: (m: typeof import('./entry')) => unknown): void {
  chunk.quiet(use);
}
