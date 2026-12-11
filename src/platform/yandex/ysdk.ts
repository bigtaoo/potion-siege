// The Yandex Games SDK (v2, https://yandex.com/dev/games/doc/en/sdk/sdk-about), wrapped like
// Playgama's Bridge (playgama/bridge.ts) so nothing in the game can be broken by it: /sdk.js is
// missing in local dev, under an adblocker and in tests, so every call is a no-op without it, every
// throw or rejection is swallowed, init() and getPlayer() are bounded, and an ad whose callbacks stop
// coming is given up (AD_START_MS, AD_PLAY_MS).

type Callback = (...args: unknown[]) => void;

export interface AdCallbacks {
  onOpen?: Callback;
  onClose?: Callback;
  onError?: Callback;
  onOffline?: Callback;
  onRewarded?: Callback;
}

/** One board query's options (leaderboards.getEntries). */
export interface EntriesOpts {
  quantityTop: number;
  includeUser: boolean;
  quantityAround: number;
}

interface BoardsApi {
  setScore?: (name: string, score: number) => unknown;
  getEntries?: (name: string, opts: EntriesOpts) => unknown;
}

/** The SDK object YaGames.init() resolves with, as used here; every member optional because it is
 *  a remote script. */
export interface YsdkShape {
  environment?: { i18n?: { lang?: string; tld?: string }; app?: { id?: string } };
  deviceInfo?: { type?: string };
  features?: {
    LoadingAPI?: { ready?: () => unknown };
    GameplayAPI?: { start?: () => unknown; stop?: () => unknown };
  };
  adv?: {
    showFullscreenAdv?: (opts: { callbacks: AdCallbacks }) => unknown;
    showRewardedVideo?: (opts: { callbacks: AdCallbacks }) => unknown;
  };
  getPlayer?: (opts?: { scopes?: boolean }) => unknown;
  /** Payments (S21): read by the shop chunk (shop/hosts/yandexPay.ts), never here. */
  getPayments?: (opts?: { signed?: boolean }) => unknown;
  /** A localStorage stand-in that survives where the browser wipes its own (iOS). */
  getStorage?: () => unknown;
  /** The boards API since 2024 (ysdk.leaderboards.setScore / getEntries). */
  leaderboards?: BoardsApi;
  /** The older one: getLeaderboards() resolves with setLeaderboardScore / getLeaderboardEntries. */
  getLeaderboards?: () => unknown;
  on?: (event: string, cb: Callback) => unknown;
}

/** The player object getPlayer() resolves with. */
export interface PlayerShape {
  getData?: (keys?: string[]) => unknown;
  setData?: (data: Record<string, unknown>, flush?: boolean) => unknown;
  isAuthorized?: () => unknown;
  getUniqueID?: () => unknown;
  getMode?: () => unknown;
}

export interface YaGlobal {
  YaGames?: { init?: () => unknown };
}

/** One row of a Yandex board. */
export interface YaEntry {
  /** The player's unique id, matched against this player's own. */
  id: string;
  name: string;
  score: number;
  rank: number;
}

/** How long boot waits for YaGames.init(); a blocked script never answers. */
export const SDK_WAIT_MS = 5000;
/** How long boot waits for getPlayer(); the save stays in the browser without it. */
export const PLAYER_WAIT_MS = 4000;
/** An ad that has not opened by then is given up, and one that opened but never closes is given up
 *  after AD_PLAY_MS: a platform that never answers must not freeze the game. */
export const AD_START_MS = 10_000;
export const AD_PLAY_MS = 120_000;

export type Wait = (ms: number) => Promise<void>;

async function settle(fn: () => unknown): Promise<unknown> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

function guard(fn: () => void): void {
  try {
    fn();
  } catch {
    /* the game's problem, never the SDK's */
  }
}

/** `p`, or `fallback` after `ms`. */
const bounded = (p: Promise<unknown>, ms: number, wait: Wait, fallback: unknown = undefined) => Promise.race([p, wait(ms).then(() => fallback)]);

export class YandexSdk {
  private sdk: YsdkShape | null = null;
  private player: PlayerShape | null = null;
  private boards: BoardsApi | null = null;
  /** The ad waiting for its end, if any: a new one gives it up. */
  private inFlight: ((paid: boolean) => void) | null = null;

  constructor(
    private readonly global: YaGlobal = globalThis as YaGlobal,
    private readonly wait: Wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    private readonly timers: { set: (fn: () => void, ms: number) => unknown; clear: (t: unknown) => void } = {
      set: (fn, ms) => setTimeout(fn, ms),
      clear: (t) => clearTimeout(t as ReturnType<typeof setTimeout>),
    },
  ) {}

  /** Runs YaGames.init(), then asks for the player once (Yandex allows 20 a 5 minutes) without a
   *  permission prompt (scopes: false, which the SDKs that no longer know it ignore); false without
   *  the script, on a rejection or after SDK_WAIT_MS. */
  async init(): Promise<boolean> {
    const init = this.global.YaGames?.init;
    if (typeof init !== 'function') return false;
    const got = await bounded(settle(() => init.call(this.global.YaGames)), SDK_WAIT_MS, this.wait);
    if (!got || typeof got !== 'object') return false;
    const sdk = got as YsdkShape;
    this.sdk = sdk;
    const player = await bounded(settle(() => sdk.getPlayer?.({ scopes: false })), PLAYER_WAIT_MS, this.wait);
    if (player && typeof player === 'object') this.player = player as PlayerShape;
    return true;
  }

  /** Yandex's safe storage (ysdk.getStorage()), null without it. */
  async safeStorage(): Promise<Storage | null> {
    const sdk = this.sdk;
    if (!sdk) return null;
    const got = (await bounded(settle(() => sdk.getStorage?.()), PLAYER_WAIT_MS, this.wait)) as Partial<Storage> | undefined;
    return got && typeof got.getItem === 'function' && typeof got.setItem === 'function' ? (got as Storage) : null;
  }

  isReady(): boolean {
    return this.sdk !== null;
  }

  hasPlayer(): boolean {
    return this.player !== null;
  }

  /** The player's language as Yandex reports it (ISO 639-1), null without it. */
  language(): string | null {
    const v = this.sdk?.environment?.i18n?.lang;
    return typeof v === 'string' && v !== '' ? v : null;
  }

  /** The Yandex domain the game runs on ('ru', 'com', 'com.tr', …), null without it. */
  tld(): string | null {
    const v = this.sdk?.environment?.i18n?.tld;
    return typeof v === 'string' && v !== '' ? v : null;
  }

  appId(): string | null {
    const v = this.sdk?.environment?.app?.id;
    return typeof v === 'string' && v !== '' ? v : null;
  }

  /** 'desktop', 'mobile', 'tablet' or 'tv'; null without it. */
  deviceType(): string | null {
    const v = this.sdk?.deviceInfo?.type;
    return typeof v === 'string' && v !== '' ? v : null;
  }

  /** The Yandex account's id while the player is signed in; null for a guest ('lite' mode), whose
   *  id does not follow them. */
  accountId(): string | null {
    const p = this.player;
    if (!p) return null;
    let signed = false;
    let id: unknown = null;
    guard(() => {
      signed = p.isAuthorized?.() === true;
      id = p.getUniqueID?.();
    });
    return signed && typeof id === 'string' && id !== '' ? id : null;
  }

  /** LoadingAPI.ready(): the game is loaded and can be played. */
  ready(): void {
    void settle(() => this.sdk?.features?.LoadingAPI?.ready?.());
  }

  gameplay(on: boolean): void {
    const api = this.sdk?.features?.GameplayAPI;
    void settle(() => (on ? api?.start?.() : api?.stop?.()));
  }

  /** The platform's pause and resume (game_api_pause / game_api_resume: its overlays, its ads). */
  onPause(cb: (paused: boolean) => void): void {
    const sdk = this.sdk;
    if (!sdk) return;
    void settle(() => sdk.on?.('game_api_pause', () => guard(() => cb(true))));
    void settle(() => sdk.on?.('game_api_resume', () => guard(() => cb(false))));
  }

  /** The player's stored data, every value as a string (anything else is stringified). */
  async load(): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    const got = await settle(() => this.player?.getData?.());
    if (!got || typeof got !== 'object') return out;
    for (const [key, v] of Object.entries(got as Record<string, unknown>)) {
      if (typeof v === 'string') out.set(key, v);
      else if (v !== null && v !== undefined) out.set(key, JSON.stringify(v));
    }
    return out;
  }

  /** Replaces the player's stored data with `data` (setData keeps no key left out); `flush` asks
   *  Yandex to write it at once rather than when it likes. */
  save(data: Map<string, string>, flush: boolean): Promise<unknown> {
    return settle(() => this.player?.setData?.(Object.fromEntries(data), flush));
  }

  /** The signed payments object (getPayments({signed: true})), null without it or after PLAYER_WAIT_MS. */
  async paymentsApi(): Promise<unknown> {
    const sdk = this.sdk;
    if (!sdk) return null;
    const got = await bounded(settle(() => sdk.getPayments?.({ signed: true })), PLAYER_WAIT_MS, this.wait);
    return got && typeof got === 'object' ? got : null;
  }

  adsHosted(): boolean {
    return typeof this.sdk?.adv?.showRewardedVideo === 'function';
  }

  /** One rewarded video: true only once Yandex said onRewarded and the ad then closed. */
  rewarded(started?: () => void): Promise<boolean> {
    const show = this.sdk?.adv?.showRewardedVideo;
    if (typeof show !== 'function') return Promise.resolve(false);
    return this.show((cb) => show.call(this.sdk?.adv, { callbacks: cb }), started, true);
  }

  /** One fullscreen ad; resolves when it closed or failed (Yandex's own cooldown closes it at once). */
  async interstitial(started?: () => void): Promise<void> {
    const show = this.sdk?.adv?.showFullscreenAdv;
    if (typeof show !== 'function') return;
    await this.show((cb) => show.call(this.sdk?.adv, { callbacks: cb }), started, false);
  }

  private show(call: (cb: AdCallbacks) => unknown, started: (() => void) | undefined, rewarded: boolean): Promise<boolean> {
    // one ad at a time: an earlier one still waiting for its end is given up as unpaid
    this.inFlight?.(false);
    return new Promise<boolean>((resolve) => {
      let paid = false;
      let timer: unknown;
      const finish = (v: boolean) => {
        if (this.inFlight !== finish) return;
        this.timers.clear(timer);
        this.inFlight = null;
        resolve(v);
      };
      const watch = (ms: number) => {
        this.timers.clear(timer);
        timer = this.timers.set(() => finish(false), ms);
      };
      this.inFlight = finish;
      watch(AD_START_MS);
      const callbacks: AdCallbacks = {
        onOpen: () => {
          if (this.inFlight !== finish) return;
          watch(AD_PLAY_MS);
          guard(() => started?.());
        },
        onClose: () => finish(rewarded && paid),
        onError: () => finish(false),
        ...(rewarded ? { onRewarded: () => void (paid = true) } : { onOffline: () => finish(false) }),
      };
      // a call that throws or rejects is an ad that failed
      try {
        const r = call(callbacks) as { then?: (ok: unknown, no: () => void) => unknown } | undefined;
        if (r && typeof r.then === 'function') r.then(undefined, () => finish(false));
      } catch {
        finish(false);
      }
    });
  }

  /** The boards API: the 2024 one, else the older object getLeaderboards() resolves with. */
  private async boardsApi(): Promise<BoardsApi | null> {
    if (this.boards) return this.boards;
    const sdk = this.sdk;
    if (!sdk) return null;
    if (typeof sdk.leaderboards?.setScore === 'function') return (this.boards = sdk.leaderboards);
    const old = (await settle(() => sdk.getLeaderboards?.())) as { setLeaderboardScore?: BoardsApi['setScore']; getLeaderboardEntries?: BoardsApi['getEntries'] } | undefined;
    if (!old || typeof old.setLeaderboardScore !== 'function') return null;
    return (this.boards = {
      setScore: (name, score) => old.setLeaderboardScore?.(name, score),
      getEntries: (name, opts) => old.getLeaderboardEntries?.(name, opts),
    });
  }

  async setScore(board: string, score: number): Promise<void> {
    const api = await this.boardsApi();
    await settle(() => api?.setScore?.(board, score));
  }

  /** The rows of `board` (the top, and this player's own when signed in), or null when Yandex gave
   *  none it could read. */
  async entries(board: string, opts: EntriesOpts): Promise<YaEntry[] | null> {
    const api = await this.boardsApi();
    const got = (await settle(() => api?.getEntries?.(board, opts))) as { entries?: unknown } | undefined;
    if (!got || !Array.isArray(got.entries)) return null;
    return got.entries
      .map((e: unknown) => e as { score?: unknown; rank?: unknown; player?: { publicName?: unknown; uniqueID?: unknown } } | null)
      .filter((e) => e && typeof e.score === 'number' && typeof e.rank === 'number')
      .map((e) => ({
        id: typeof e!.player?.uniqueID === 'string' ? e!.player.uniqueID : '',
        name: typeof e!.player?.publicName === 'string' ? e!.player.publicName : '',
        score: e!.score as number,
        rank: e!.rank as number,
      }));
  }
}
