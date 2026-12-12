// The Playgama Bridge SDK (v2, https://wiki.playgama.com/playgama/bridge-sdk), wrapped like the
// CrazyGames SDK (crazygames/sdk.ts) so nothing in the game can be broken by it: the script is
// missing in local dev, under an adblocker and in tests, so every call is a no-op without it,
// every throw or rejection is swallowed, initialize() is bounded (BRIDGE_WAIT_MS), and an ad
// whose states stop coming is given up (AD_START_MS, AD_PLAY_MS). Adapted from D:\standing's
// client/src/platform/playgama/bridge.ts.

export type BridgeData = Record<string, string | number | boolean>;

type Listener = (...args: unknown[]) => void;

interface Emitter {
  on?: (event: string, cb: Listener) => unknown;
}

/** The SDK as used here; every member optional because it is a remote script. */
export interface BridgeShape {
  initialize?: () => unknown;
  version?: string;
  platform?: Emitter & {
    id?: string;
    language?: string;
    isAudioEnabled?: boolean;
    isExternalLinksAllowed?: boolean;
    sendMessage?: (message: string) => unknown;
  };
  storage?: {
    get?: (keys: string[], tryParseJson?: boolean) => unknown;
    set?: (keys: string[], values: string[]) => unknown;
  };
  advertisement?: Emitter & {
    isInterstitialSupported?: boolean;
    isRewardedSupported?: boolean;
    showInterstitial?: (placement?: string) => unknown;
    showRewarded?: (placement?: string) => unknown;
    checkAdBlock?: () => unknown;
  };
  device?: { type?: string };
  player?: { id?: string | null; isAuthorized?: boolean };
  analytics?: { send?: (event: string, data?: BridgeData) => unknown };
  /** Payments (S21): read by the shop chunk (shop/hosts/playgamaPay.ts), never here. */
  payments?: unknown;
  leaderboards?: {
    type?: string;
    setScore?: (id: string, score: number) => unknown;
    getEntries?: (id: string) => unknown;
  };
}

/** One row of a Bridge leaderboard. */
export interface BridgeEntry {
  id: string;
  name: string;
  score: number;
  rank: number;
}

/** The page's Bridge <script> as init() watches it: present, and whether it failed. */
interface ScriptTag {
  addEventListener?: (event: 'error', cb: () => void) => unknown;
}

export interface BridgeGlobal {
  bridge?: BridgeShape;
  document?: { querySelector?: (selector: string) => ScriptTag | null };
  /** Set by the tag's onerror (vite.playgama.config.js): the script cannot come. */
  __sdkFailed?: boolean;
}

/** How long boot waits for initialize() once the script is in. */
export const BRIDGE_WAIT_MS = 5000;
/** How long boot waits for the script itself to arrive, apart from initialize()'s own budget: a
 *  slow line's download does not eat into it, and a blocked script never answers. The tag used to
 *  hold the page up for as long as it took; this caps that. */
export const BRIDGE_ARRIVAL_MS = 10_000;
/** The tag is async (vite.playgama.config.js), so the game can start before Bridge has arrived:
 *  init() looks for it again this often while the tag is still loading. */
export const BRIDGE_POLL_MS = 50;
const SDK_TAG = 'script[src*="playgama-bridge"]';
/** An ad that has not opened by then is given up, and one that opened but never closes is given
 *  up after AD_PLAY_MS, as on CrazyGames: a platform that never answers must not freeze the game. */
export const AD_START_MS = 10_000;
export const AD_PLAY_MS = 120_000;
/** How long boot waits for the adblock probe; no answer counts as no adblocker. */
export const ADBLOCK_WAIT_MS = 1500;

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

type AdEvent = 'rewarded_state_changed' | 'interstitial_state_changed';

export class PlaygamaBridge {
  private sdk: BridgeShape | null = null;
  private adblock = false;
  /** The ad waiting for its end, if any: states of its kind go to it. */
  private inFlight: { event: AdEvent; listen: (state: unknown) => void } | null = null;
  private readonly subscribed = new Set<AdEvent>();

  constructor(
    private readonly global: BridgeGlobal = globalThis as BridgeGlobal,
    private readonly wait: Wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    private readonly timers: { set: (fn: () => void, ms: number) => unknown; clear: (t: unknown) => void } = {
      set: (fn, ms) => setTimeout(fn, ms),
      clear: (t) => clearTimeout(t as ReturnType<typeof setTimeout>),
    },
  ) {}

  /** Runs initialize() and probes for an adblocker; false without the script (none came within
   *  BRIDGE_ARRIVAL_MS), on a rejection or after BRIDGE_WAIT_MS of initialize(). */
  async init(): Promise<boolean> {
    await this.arrival();
    const sdk = this.global.bridge;
    if (!sdk || typeof sdk.initialize !== 'function') return false;
    const done = settle(async () => {
      await sdk.initialize?.();
      return true;
    });
    if ((await Promise.race([done, this.wait(BRIDGE_WAIT_MS).then(() => false)])) !== true) return false;
    this.sdk = sdk;
    const probe = settle(() => sdk.advertisement?.checkAdBlock?.());
    this.adblock = (await Promise.race([probe, this.wait(ADBLOCK_WAIT_MS).then(() => false)])) === true;
    return true;
  }

  /** Waits while the page has a Bridge tag that has neither run nor failed, BRIDGE_ARRIVAL_MS at
   *  most. No tag (local dev, tests) means no wait. A tag that failed before this ran is only known
   *  by the budget running out. */
  private async arrival(): Promise<void> {
    let found: ScriptTag | null | undefined;
    try {
      found = this.global.bridge ? null : this.global.document?.querySelector?.(SDK_TAG);
    } catch {
      found = null;
    }
    if (!found) return;
    const tag = found;
    let failed = false;
    guard(() => tag.addEventListener?.('error', () => (failed = true)));
    let waited = 0;
    while (!this.global.bridge && !failed && !this.global.__sdkFailed && waited + BRIDGE_POLL_MS < BRIDGE_ARRIVAL_MS) {
      await this.wait(BRIDGE_POLL_MS);
      waited += BRIDGE_POLL_MS;
    }
  }

  isReady(): boolean {
    return this.sdk !== null;
  }

  /** The platform Bridge runs on ('playgama', 'playgama_sandbox', 'mock', …); null without it. */
  platformId(): string | null {
    const id = this.sdk?.platform?.id;
    return typeof id === 'string' && id !== '' ? id : null;
  }

  version(): string | null {
    const v = this.sdk?.version;
    return typeof v === 'string' ? v : null;
  }

  /** The player's language as the platform reports it (ISO 639-1), null without it. */
  language(): string | null {
    const v = this.sdk?.platform?.language;
    return typeof v === 'string' && v !== '' ? v : null;
  }

  /** Whether the portal lets the game show links to other sites (rule 1.2.6); no only when it says so is false. */
  linksAllowed(): boolean {
    return this.sdk?.platform?.isExternalLinksAllowed === true;
  }

  /** 'mobile', 'tablet', 'desktop' or 'tv'; null without it. */
  deviceType(): string | null {
    const v = this.sdk?.device?.type;
    return typeof v === 'string' && v !== '' ? v : null;
  }

  /** The portal's account id while the player is signed in; null for a guest (whose id, where the
   *  portal gives one, is no account and does not follow them). */
  accountId(): string | null {
    const p = this.sdk?.player;
    return p?.isAuthorized === true && typeof p.id === 'string' && p.id !== '' ? p.id : null;
  }

  /** Whether the game draws Bridge's leaderboards itself (`in_game`: Bridge SaaS on Playgama). */
  boardsInGame(): boolean {
    return this.sdk?.leaderboards?.type === 'in_game';
  }

  setScore(board: string, score: number): void {
    void settle(() => this.sdk?.leaderboards?.setScore?.(board, score));
  }

  /** The rows of `board`, or null when Bridge gave none it could read. */
  async entries(board: string): Promise<BridgeEntry[] | null> {
    const got = await settle(() => this.sdk?.leaderboards?.getEntries?.(board));
    if (!Array.isArray(got)) return null;
    return got
      .map((e: unknown) => e as { id?: unknown; name?: unknown; score?: unknown; rank?: unknown } | null)
      .filter((e) => e && typeof e.score === 'number' && typeof e.rank === 'number')
      .map((e) => ({ id: String(e!.id ?? ''), name: typeof e!.name === 'string' ? e!.name : '', score: e!.score as number, rank: e!.rank as number }));
  }

  /** game_ready, gameplay_started, gameplay_stopped, player_got_achievement. */
  send(message: string): void {
    void settle(() => this.sdk?.platform?.sendMessage?.(message));
  }

  /** One custom analytics event (Bridge 2.3.0 and newer; a no-op before). */
  track(event: string, data?: BridgeData): void {
    void settle(() => this.sdk?.analytics?.send?.(event, data));
  }

  /** The platform's pause: true when it asks the game to stop (an overlay, the tab hidden). */
  onPause(cb: (paused: boolean) => void): void {
    void settle(() => this.sdk?.platform?.on?.('pause_state_changed', (p) => guard(() => cb(p === true))));
  }

  /** The platform's sound switch: called now with whether to mute, then on every change. */
  onMute(cb: (muted: boolean) => void): void {
    if (!this.sdk) return;
    guard(() => cb(this.sdk?.platform?.isAudioEnabled === false));
    void settle(() => this.sdk?.platform?.on?.('audio_state_changed', (on) => guard(() => cb(on === false))));
  }

  /** Reads `keys` in one call; values come back as strings (objects are stringified again). */
  async load(keys: string[]): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    const got = await settle(() => this.sdk?.storage?.get?.(keys, false));
    if (!Array.isArray(got)) return out;
    keys.forEach((key, i) => {
      const v: unknown = got[i];
      if (typeof v === 'string') out.set(key, v);
      else if (v !== null && v !== undefined) out.set(key, JSON.stringify(v));
    });
    return out;
  }

  /** Bridge's payments object while it says it supports them, else null. */
  paymentsApi(): unknown {
    const p = this.sdk?.payments as { isSupported?: unknown } | undefined;
    return p && p.isSupported === true ? p : null;
  }

  save(entries: Map<string, string>): Promise<unknown> {
    return settle(() => this.sdk?.storage?.set?.([...entries.keys()], [...entries.values()]));
  }

  hasAdblock(): boolean {
    return this.adblock;
  }

  rewardedSupported(): boolean {
    return this.sdk?.advertisement?.isRewardedSupported === true;
  }

  /** One rewarded ad: true only once Bridge said 'rewarded' and the ad then closed. */
  rewarded(started?: () => void): Promise<boolean> {
    if (!this.rewardedSupported()) return Promise.resolve(false);
    return this.show('rewarded_state_changed', (ad) => ad.showRewarded?.(), started);
  }

  /** One interstitial; resolves when it closed or failed (a cooldown fails at once). */
  async interstitial(started?: () => void): Promise<void> {
    if (this.sdk?.advertisement?.isInterstitialSupported !== true) return;
    await this.show('interstitial_state_changed', (ad) => ad.showInterstitial?.(), started);
  }

  private show(event: AdEvent, call: (ad: NonNullable<BridgeShape['advertisement']>) => unknown, started?: () => void): Promise<boolean> {
    const ad = this.sdk?.advertisement;
    if (!ad || typeof ad.on !== 'function') return Promise.resolve(false);
    // one ad at a time: an earlier one still waiting for its end is given up as unpaid
    this.inFlight?.listen('failed');
    return new Promise<boolean>((resolve) => {
      let paid = false;
      let timer: unknown;
      const watch = (ms: number) => {
        this.timers.clear(timer);
        timer = this.timers.set(() => listen('failed'), ms);
      };
      const listen = (state: unknown) => {
        if (this.inFlight?.listen !== listen) return;
        if (state === 'opened') {
          watch(AD_PLAY_MS);
          guard(() => started?.());
        } else if (state === 'rewarded') paid = true;
        else if (state === 'closed' || state === 'failed') {
          this.timers.clear(timer);
          this.inFlight = null;
          resolve(paid && state === 'closed');
        }
      };
      this.inFlight = { event, listen };
      watch(AD_START_MS);
      if (!this.subscribed.has(event)) {
        this.subscribed.add(event);
        void settle(() => ad.on?.(event, (s) => this.inFlight?.event === event && this.inFlight.listen(s)));
      }
      try {
        call(ad);
      } catch {
        listen('failed');
      }
    });
  }
}
