// In the main chunk: loads the live chunk (live/entry.ts) and hands it to `use`. A chunk that
// fails to load (offline, a release half out) leaves the screen as it was.

export function live(use: (m: typeof import('./entry')) => unknown): void {
  void import('./entry').then(use).catch(() => {});
}
