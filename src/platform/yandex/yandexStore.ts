import type { KeyValueStore } from '../types';
import type { YandexSdk } from './ysdk';

// Yandex keeps a player's data as one object (player.getData / setData), asynchronously, while the
// game's KeyValueStore is synchronous: every key is read once at boot into a cache, writes land in
// the cache at once and go to Yandex together after SAVE_MS, the whole object in one setData call
// (setData replaces the stored object, so no key is left out). Yandex takes 100 setData calls in 5
// minutes, so a burst of writes is one call and the calls come at most every SAVE_MS. A hidden page may get no next timer, so while it is
// hidden every write goes at once with flush, and `flush` sends what waits.

/** How long writes gather before one setData call: under Yandex's 100 in 5 minutes. */
export const SAVE_MS = 4000;

export class YandexStore implements KeyValueStore {
  private dirty = false;
  private queued = false;

  private constructor(
    private readonly sdk: { save(data: Map<string, string>, flush: boolean): unknown },
    private readonly cache: Map<string, string>,
    private readonly later: (fn: () => void, ms: number) => void,
    private readonly hidden: () => boolean,
  ) {}

  static async create(
    sdk: Pick<YandexSdk, 'load'> & { save(data: Map<string, string>, flush: boolean): unknown },
    later: (fn: () => void, ms: number) => void = (fn, ms) => void setTimeout(fn, ms),
    hidden: () => boolean = () => typeof document !== 'undefined' && document.visibilityState === 'hidden',
  ): Promise<YandexStore> {
    return new YandexStore(sdk, await sdk.load(), later, hidden);
  }

  getItem(key: string): string | null {
    return this.cache.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.cache.get(key) === value) return;
    this.cache.set(key, value);
    this.dirty = true;
    if (this.hidden()) return void this.flush();
    if (this.queued) return;
    this.queued = true;
    this.later(() => void this.send(false), SAVE_MS);
  }

  /** Sends what waits now, asking Yandex to write it at once (the page is going away, or a
   *  purchase was granted); resolves once Yandex answered. */
  flush(): Promise<void> {
    return this.send(true);
  }

  private async send(now: boolean): Promise<void> {
    this.queued = false;
    if (!this.dirty) return;
    this.dirty = false;
    await this.sdk.save(new Map(this.cache), now);
  }
}
