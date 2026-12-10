// In the main chunk: loads the live chunk (live/entry.ts) and hands it to `use`. A chunk that
// fails to load (offline, a release half out) leaves the screen as it was.

export function live(use: (m: typeof import('./entry')) => unknown): void {
  void import('./entry').then(use).catch(() => {});
}

/** The stages a save must have cleared before the home screen loads the chunk at all: the pass's
 *  UNLOCK_CLEARED (pass.json), and no event may ask for fewer (server/eventKeys.mjs). */
export const LIVE_FROM = 5;
