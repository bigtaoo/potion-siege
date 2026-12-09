// The CrazyGames SDK v3, wrapped so nothing in the game can be broken by it. Adapted from
// D:\daydayup\client\src\platform\crazygames\sdk.ts, which carries the live findings:
//  - the SDK is missing in local dev, under an adblocker and in tests, so every call is a
//    no-op without it, and every throw or rejection is swallowed (`settle`);
//  - its init() can simply never settle, so every await is bounded (SDK_WAIT_MS);
//  - `environment` appears only after init has run, so it is polled, and v2's
//    promise-returning getEnvironment() is read too;
//  - an unfilled ad arrives as adError, which is normal and resolves false.
// The data module (`SDK.data`) is a synchronous localStorage look-alike: cloud storage for
// signed-in players, local for guests, carried over on sign-in. It only exists after init,
// which is why boot waits for the SDK before reading the save.

export type CgEnvironment = 'local' | 'crazygames' | 'disabled';
export type CgAdType = 'midgame' | 'rewarded';

export interface CgAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: unknown) => void;
}

export interface CgUser {
  username?: unknown;
}

/** The SDK as used here; every member optional because it is a remote script. */
export interface CgSdkShape {
  environment?: string;
  getEnvironment?: () => unknown;
  init?: () => unknown;
  game?: {
    loadingStart?: () => unknown;
    loadingStop?: () => unknown;
    gameplayStart?: () => unknown;
    gameplayStop?: () => unknown;
    happytime?: () => unknown;
    /** The portal's own toggles; muteAudio is set when the player muted the game there. */
    settings?: { muteAudio?: unknown };
    addSettingsChangeListener?: (listener: (settings: unknown) => void) => unknown;
    /** Invite links (read by social/portal.ts): one carrying `params`, and the parameter a link opened the game with. */
    inviteLink?: (params: Record<string, string>) => unknown;
    getInviteParam?: (key: string) => unknown;
  };
  ad?: {
    requestAd?: (type: CgAdType, callbacks: CgAdCallbacks) => unknown;
    hasAdblock?: () => unknown;
    /** Throws an error with code 'adsDisabledBasicLaunch' while the game is in Basic Launch. */
    prefetchAd?: (type: CgAdType) => unknown;
  };
  user?: {
    /** e.g. { countryCode: 'DE', locale: 'en-US', device: { type: 'desktop' }, applicationType: 'web' } */
    systemInfo?: { countryCode?: unknown; locale?: unknown; device?: { type?: unknown }; applicationType?: unknown };
    /** False where the portal has no accounts (some partner sites). */
    isUserAccountAvailable?: unknown;
    getUser?: () => unknown;
    /** A JWT whose payload holds the account's `userId`; rejects for a guest. */
    getUserToken?: () => unknown;
    addAuthListener?: (listener: (user: unknown) => void) => unknown;
  };
  banner?: {
    requestBanner?: (opts: { id: string; width: number; height: number }) => unknown;
    clearBanner?: (containerId: string) => unknown;
  };
  data?: {
    getItem?: (key: string) => unknown;
    setItem?: (key: string, value: string) => unknown;
  };
}

export interface CgGlobal {
  CrazyGames?: { SDK?: CgSdkShape };
  /** Set by the tag's onerror (vite.crazygames.config.js): the script cannot come. */
  __sdkFailed?: boolean;
}

/** How long boot waits for the SDK's init and environment once the script is in. */
export const SDK_WAIT_MS = 3000;
/** How long boot waits for the async script itself, apart from SDK_WAIT_MS: a slow line's
 *  download does not eat into init's time. A blocked script says so at once (its onerror flag);
 *  one that hangs is given up here. */
export const SDK_ARRIVAL_MS = 10_000;
/** An ad that has not started by then is given up, and one that started but never says it
 *  ended is given up after AD_PLAY_MS: an SDK that never calls back must not freeze the game. */
export const AD_START_MS = 10_000;
export const AD_PLAY_MS = 120_000;
/** How long boot waits for the adblock probe; no answer counts as no adblocker. */
export const ADBLOCK_WAIT_MS = 1500;
/** How long boot waits for the signed-in player's token; no answer counts as a guest. */
export const USER_WAIT_MS = 1500;
const POLL_MS = 50;

/** Runs fn, awaiting a promise, and turns every failure into undefined. */
export async function settle(fn: () => unknown): Promise<unknown> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

/** Calls a game hook from an SDK callback without letting its throw reach the SDK. */
function guard(fn: (() => void) | undefined): void {
  try {
    fn?.();
  } catch {
    /* the hook's problem, never the ad's */
  }
}

function isEnvironment(v: unknown): v is CgEnvironment {
  return v === 'local' || v === 'crazygames' || v === 'disabled';
}

export class CrazyGamesSdk {
  private sdk: CgSdkShape | null = null;
  private env: CgEnvironment = 'disabled';
  private adblock: boolean | null = null;
  private basicLaunch: boolean | null = null;

  constructor(
    private readonly global: CgGlobal = globalThis as CgGlobal,
    private readonly now: () => number = () => Date.now(),
    private readonly sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
  ) {}

  /** Waits for the script (SDK_ARRIVAL_MS at most), runs its init and reads the environment
   *  (SDK_WAIT_MS at most); 'disabled' on every failure, never a rejection. */
  async init(): Promise<CgEnvironment> {
    const arrival = this.now() + SDK_ARRIVAL_MS;
    for (;;) {
      const sdk = this.global.CrazyGames?.SDK;
      if (sdk) {
        this.sdk = sdk;
        break;
      }
      if (this.global.__sdkFailed || this.now() >= arrival) return 'disabled';
      await this.sleep(POLL_MS);
    }
    const deadline = this.now() + SDK_WAIT_MS;
    await this.until(deadline, settle(() => this.sdk?.init?.()));
    for (;;) {
      const prop = this.sdk?.environment;
      if (isEnvironment(prop)) return (this.env = prop);
      const asked = await this.until(deadline, settle(() => this.sdk?.getEnvironment?.()));
      if (isEnvironment(asked)) return (this.env = asked);
      if (this.now() >= deadline) return 'disabled';
      await this.sleep(POLL_MS);
    }
  }

  /** The value of `work`, or undefined once `deadline` passes. */
  private async until(deadline: number, work: Promise<unknown>): Promise<unknown> {
    let done = false;
    let value: unknown;
    void work.then((v) => {
      value = v;
      done = true;
    });
    for (;;) {
      await Promise.resolve();
      if (done || this.now() >= deadline) return value;
      await this.sleep(POLL_MS);
    }
  }

  environment(): CgEnvironment {
    return this.env;
  }

  /** A real portal page or a whitelisted dev domain ('local' serves test ads). */
  isEnabled(): boolean {
    return this.env === 'local' || this.env === 'crazygames';
  }

  loadingStart(): void {
    void settle(() => this.sdk?.game?.loadingStart?.());
  }

  loadingStop(): void {
    void settle(() => this.sdk?.game?.loadingStop?.());
  }

  gameplayStart(): void {
    void settle(() => this.sdk?.game?.gameplayStart?.());
  }

  gameplayStop(): void {
    void settle(() => this.sdk?.game?.gameplayStop?.());
  }

  happytime(): void {
    void settle(() => this.sdk?.game?.happytime?.());
  }

  /** One ad; true only if it finished. A synchronous throw means no callback will come. */
  async requestAd(type: CgAdType, hooks: CgAdCallbacks = {}): Promise<boolean> {
    const fn = this.sdk?.ad?.requestAd;
    if (!this.isEnabled() || typeof fn !== 'function') return false;
    return new Promise<boolean>((resolve) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const watch = (ms: number) => {
        clearTimeout(timer);
        timer = setTimeout(() => finish(false), ms);
      };
      const finish = (ok: boolean) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(ok);
        }
      };
      watch(AD_START_MS);
      try {
        fn.call(this.sdk?.ad, type, {
          adStarted: () => {
            if (!settled) watch(AD_PLAY_MS);
            guard(hooks.adStarted);
          },
          adFinished: () => {
            guard(hooks.adFinished);
            finish(true);
          },
          adError: (error: unknown) => {
            guard(() => hooks.adError?.(error));
            finish(false);
          },
        });
      } catch {
        guard(() => hooks.adError?.(new Error('requestAd threw')));
        finish(false);
      }
    });
  }

  /** Cached after the first answer; an unanswerable probe says false (offer, let it fail). */
  async hasAdblock(): Promise<boolean> {
    if (this.adblock !== null) return this.adblock;
    const fn = this.sdk?.ad?.hasAdblock;
    if (typeof fn !== 'function') return false;
    const answer = await this.until(this.now() + ADBLOCK_WAIT_MS, settle(() => fn.call(this.sdk?.ad)));
    // no answer in time is not cached: a later ask may still get one
    if (answer === undefined) return false;
    this.adblock = answer === true;
    return this.adblock;
  }

  /** Whether the portal serves this game ads at all: none in Basic Launch, where every request
   *  ends in adError. prefetchAd is the one call that says so at once, and it only warms the
   *  next midgame ad (funny's live finding). Asked once. */
  adsAllowed(): boolean {
    if (this.basicLaunch === null) {
      try {
        this.sdk?.ad?.prefetchAd?.call(this.sdk.ad, 'midgame');
        this.basicLaunch = false;
      } catch (e) {
        this.basicLaunch = (e as { code?: unknown } | null)?.code === 'adsDisabledBasicLaunch';
      }
    }
    return !this.basicLaunch;
  }

  /** Fills a container with a banner of an explicit size: the responsive request found no
   *  size to fit even in a sized container (daydayup's live finding). */
  async requestBanner(id: string, width: number, height: number): Promise<void> {
    await settle(() => this.sdk?.banner?.requestBanner?.({ id, width, height }));
  }

  clearBanner(id: string): void {
    void settle(() => this.sdk?.banner?.clearBanner?.(id));
  }

  /** Whether the page offers CrazyGames accounts; false without the SDK. */
  accountsAvailable(): boolean {
    return this.isEnabled() && this.sdk?.user?.isUserAccountAvailable === true;
  }

  /** The signed-in user's name, null for a guest or on any failure. */
  async userName(): Promise<string | null> {
    const user = (await settle(() => this.sdk?.user?.getUser?.())) as CgUser | null | undefined;
    return typeof user?.username === 'string' && user.username !== '' ? user.username : null;
  }

  /** The signed-in account's token (a JWT the portal signs, good for an hour), which our server
   *  checks (server/cgToken.mjs); null for a guest, on any failure or after USER_WAIT_MS. */
  async userToken(): Promise<string | null> {
    if (!this.isEnabled()) return null;
    const token = await this.until(this.now() + USER_WAIT_MS, settle(() => this.sdk?.user?.getUserToken?.()));
    return typeof token === 'string' ? token : null;
  }

  /** The signed-in account's id, read from its token's payload (the token is not checked here:
   *  the id only names whose save copy this is); null for a guest, on any failure or after
   *  USER_WAIT_MS. */
  async userId(token?: string | null): Promise<string | null> {
    if (token === undefined) token = await this.userToken();
    if (typeof token !== 'string') return null;
    try {
      const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const id = (JSON.parse(atob(part)) as { userId?: unknown } | null)?.userId;
      return typeof id === 'string' && id !== '' ? id : null;
    } catch {
      return null;
    }
  }

  /** The player's locale as the portal sees it (e.g. 'de-DE'), null without the SDK. */
  locale(): string | null {
    if (!this.isEnabled()) return null;
    const v = this.sdk?.user?.systemInfo?.locale;
    return typeof v === 'string' && v !== '' ? v : null;
  }

  /** The player's country as the portal sees it (e.g. 'DE'), null without the SDK. */
  countryCode(): string | null {
    if (!this.isEnabled()) return null;
    const v = this.sdk?.user?.systemInfo?.countryCode;
    return typeof v === 'string' && /^[A-Za-z]{2}$/.test(v) ? v.toUpperCase() : null;
  }

  /** 'desktop', 'tablet' or 'mobile' as the portal sees it, null without the SDK. */
  deviceType(): string | null {
    if (!this.isEnabled()) return null;
    const v = this.sdk?.user?.systemInfo?.device?.type;
    return typeof v === 'string' && v !== '' ? v : null;
  }

  /** Where the portal runs the game: 'web' (a browser), 'google_play_store' or 'apple_store'
   *  (CrazyGames' own apps) or 'pwa'; null without the SDK or with an odd value. From
   *  D:\standing's 00b3a0f. */
  applicationType(): string | null {
    if (!this.isEnabled()) return null;
    const v = this.sdk?.user?.systemInfo?.applicationType;
    return typeof v === 'string' && /^[a-z_]{1,32}$/.test(v) ? v : null;
  }

  /** The portal's mute: called now with the current state, then on every change. */
  onMuteChange(listener: (muted: boolean) => void): void {
    if (!this.isEnabled()) return;
    const read = (settings: unknown) => (settings as { muteAudio?: unknown } | null | undefined)?.muteAudio === true;
    guard(() => listener(read(this.sdk?.game?.settings)));
    void settle(() => this.sdk?.game?.addSettingsChangeListener?.((settings) => guard(() => listener(read(settings)))));
  }

  onAuthChange(listener: () => void): void {
    void settle(() => this.sdk?.user?.addAuthListener?.(() => guard(listener)));
  }

  /** The data module as a key/value store, or null when this page has none. */
  dataStore(): { getItem(key: string): string | null; setItem(key: string, value: string): void } | null {
    const data = this.sdk?.data;
    if (!this.isEnabled() || typeof data?.getItem !== 'function' || typeof data.setItem !== 'function') return null;
    return {
      getItem: (key) => {
        const v = data.getItem?.(key);
        return typeof v === 'string' ? v : null;
      },
      setItem: (key, value) => void data.setItem?.(key, value),
    };
  }
}
