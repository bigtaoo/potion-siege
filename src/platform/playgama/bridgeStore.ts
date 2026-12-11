import type { KeyValueStore } from '../types';
import type { PlaygamaBridge } from './bridge';

// Bridge storage is asynchronous while the game's KeyValueStore is synchronous, so every key the
// game keeps is read once at boot into a cache; writes land in the cache at once and go to Bridge
// together on the next tick, one call per batch, as Playgama asks. A hidden page may get no next
// tick, so while it is hidden every write goes at once, and `flush` sends what waits.

export class BridgeStore implements KeyValueStore {
  private pending = new Map<string, string>();
  private queued = false;

  private constructor(
    private readonly bridge: { save(entries: Map<string, string>): unknown },
    private readonly cache: Map<string, string>,
    private readonly later: (fn: () => void) => void,
    private readonly hidden: () => boolean,
  ) {}

  static async create(
    bridge: Pick<PlaygamaBridge, 'load'> & { save(entries: Map<string, string>): unknown },
    keys: string[],
    later: (fn: () => void) => void = (fn) => void setTimeout(fn, 0),
    hidden: () => boolean = () => typeof document !== 'undefined' && document.visibilityState === 'hidden',
  ): Promise<BridgeStore> {
    return new BridgeStore(bridge, await bridge.load(keys), later, hidden);
  }

  getItem(key: string): string | null {
    return this.cache.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.cache.set(key, value);
    this.pending.set(key, value);
    if (this.hidden()) return void this.flush();
    if (this.queued) return;
    this.queued = true;
    this.later(() => void this.flush());
  }

  /** Sends what waits; resolves once Bridge answered (the shop waits for it before consuming). */
  async flush(): Promise<void> {
    this.queued = false;
    if (this.pending.size === 0) return;
    const batch = this.pending;
    this.pending = new Map();
    await this.bridge.save(batch);
  }
}
