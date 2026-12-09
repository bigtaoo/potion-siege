// In the main chunk: loads the social chunk (social/entry.ts) and hands it to `use`. A chunk that
// fails to load (offline, a release half out) leaves the screen as it was.

export function social(use: (m: typeof import('./entry')) => unknown): void {
  void import('./entry').then(use).catch(() => {});
}
