// Yandex Games: the browser host plus the Yandex SDK (ysdk.ts) for the player's cloud data, ads,
// the platform's pause, its loading and gameplay signals, its language and its leaderboards. Built
// with `create()`, which waits (bounded) for the SDK and reads the save through it first. Shaped
// like PlaygamaPlatform.

import { backed } from '../../board/backedBoard';
import { serverBoard } from '../../board/serverBoard';
import { accountOwner, GUEST } from '../../save/saveCopies';
import { keepSaves, vaultFor } from '../../save/saveKeeper';
import { SaveMirror } from '../../save/saveMirror';
import { SafeStore, type Payments, type Platform } from '../types';
import { WebPlatform } from '../web';
import { YandexBoard } from './yandexBoard';
import { YandexStore } from './yandexStore';
import { YandexSdk } from './ysdk';

/** Our collector (play statistics, replays, save copies, our boards) stays off on Yandex: the
 *  platform's CSP lets the game reach no outside host the console has not approved, and personal
 *  data needs grounds and consent there (ref/design/platforms-2026-12.md). Turn it on only once
 *  ps.gamestao.com is approved in the draft's CSP tab. */
export const COLLECTOR_ON_YANDEX = false;

const isLocal = (h: string) => h === 'localhost' || h === '[::1]' || h.startsWith('127.');

export class YandexPlatform extends WebPlatform implements Platform {
  /** 'web' without the SDK and on a developer's own machine (the SDK's dev proxy), so a preview
   *  never counts as a Yandex player. */
  override readonly name: string;
  readonly collectorBlocked: boolean;
  /** Yandex allows no links out of the game. */
  override readonly openUrl = undefined;
  private playing = false;
  /** LoadingAPI.ready() has gone; until then a gameplayStart only waits for it. */
  private ready = false;
  private startWaiting = false;
  private paused = false;
  private adOn = false;
  private muteListener: ((muted: boolean) => void) | null = null;
  private pauseListener: (() => void) | null = null;
  /** Where the save was restored from at boot ('none': Yandex's own was the best). */
  private restored = 'none';
  private cloud: YandexStore | null = null;

  private constructor(
    private readonly sdk: YandexSdk,
    doc: Document,
    win: Window,
    host: string,
  ) {
    super();
    this.name = sdk.isReady() && !isLocal(host) ? 'yandex' : 'web';
    this.collectorBlocked = sdk.isReady() && !COLLECTOR_ON_YANDEX;
    // the platform's pause (its overlays, its ads) silences the game, stops a battle under its pause
    // panel, and the save goes at once: a page on its way out may get no next timer
    sdk.onPause((paused) => {
      this.paused = paused;
      this.mute();
      if (paused) this.hold();
    });
    // a hidden tab pauses the battle as well (the audio engine silences itself)
    doc.addEventListener('visibilitychange', () => doc.visibilityState === 'hidden' && this.hold());
    win.addEventListener('pagehide', () => void this.cloud?.flush());
  }

  static async create(sdk = new YandexSdk(), doc: Document = document, win: Window = window, host = location.hostname): Promise<YandexPlatform> {
    const ok = await sdk.init();
    const platform = new YandexPlatform(sdk, doc, win, host);
    const store = sdk.hasPlayer() ? await YandexStore.create(sdk) : null;
    // Yandex's safe storage stands in for the browser's, which iOS wipes
    const local = (await sdk.safeStorage()) ?? undefined;
    const account = sdk.accountId();
    console.info(`[potion-siege] Yandex SDK: ${ok ? 'up' : 'unavailable'}, save: ${store ? 'player data' : local ? 'safe storage' : 'localStorage'}, ${account ? 'signed in' : 'guest'}`);
    // without a player the save stays on the device; with one, our copies of the save stay on the
    // device beside it (the mirror), so a save made while Yandex's data was out of reach comes back
    if (local) platform.storage = new SafeStore(local);
    if (store) {
      platform.cloud = store;
      platform.storage = new SafeStore(store);
    }
    const url = vaultFor(platform.collectorBlocked);
    const mirror = local ? new SaveMirror(local) : undefined;
    const keeper = await keepSaves(platform.storage, account ? accountOwner(account, 'ya') : GUEST, { url, mirror, doc, win });
    platform.storage = new SafeStore(keeper);
    platform.leaderboard = backed(ok ? new YandexBoard(sdk) : null, serverBoard(url, keeper, platform.name));
    if (keeper.restored) platform.restored = keeper.restored.adopted ? `${keeper.restored.source}-adopted` : keeper.restored.source;
    return platform;
  }

  /** Yandex's language first, then the browser's. */
  override languages(): string[] {
    const lang = this.sdk.language();
    return lang ? [lang, ...super.languages()] : super.languages();
  }

  /** The Yandex domain (when the SDK still names it), the device as Yandex sees it, the sign-in and
   *  where the save came from. */
  sessionProps(): Record<string, string | boolean> {
    return { sdk: `yandex/${this.sdk.tld() ?? 'none'}`, yaDevice: this.sdk.deviceType() ?? '?', signedIn: this.sdk.accountId() !== null, restored: this.restored };
  }

  override loaded(): void {
    if (this.ready) return;
    this.ready = true;
    this.sdk.ready();
    if (this.startWaiting) {
      this.startWaiting = false;
      this.gameplayStart();
    }
  }

  // only real changes reach the platform, and no start goes out before LoadingAPI.ready()
  override gameplayStart(): void {
    if (!this.ready) return void (this.startWaiting = true);
    if (this.playing) return;
    this.playing = true;
    this.sdk.gameplay(true);
  }

  override gameplayStop(): void {
    this.startWaiting = false;
    if (!this.playing) return;
    this.playing = false;
    this.sdk.gameplay(false);
  }

  override rewardedAvailable(): boolean {
    return this.sdk.adsHosted();
  }

  override rewarded(onStart: () => void): Promise<boolean> {
    return this.during(() => this.sdk.rewarded(() => this.adStarted(onStart)));
  }

  override midgame(onStart: () => void): Promise<void> {
    return this.during(() => this.sdk.interstitial(() => this.adStarted(onStart)));
  }

  /** The platform's pause silences the game (the game mutes itself for its own ads). */
  override onHostMute(listener: (muted: boolean) => void): void {
    this.muteListener = listener;
    this.mute();
  }

  /** The platform's pause and a hidden tab open the game's own: the player taps Resume. */
  onHostPause(listener: () => void): void {
    this.pauseListener = listener;
  }

  private adStarted(onStart: () => void): void {
    this.adOn = true;
    this.mute();
    onStart();
  }

  /** Gameplay stops before an ad and starts again after it, as Yandex asks. */
  private async during<T>(ad: () => Promise<T>): Promise<T> {
    const was = this.playing;
    if (was) this.gameplayStop();
    try {
      return await ad();
    } finally {
      this.adOn = false;
      this.mute();
      if (was) this.gameplayStart();
    }
  }

  /** Yandex's signed payments (S21); the adapter is in the shop chunk. */
  async payments(): Promise<Payments | null> {
    const api = await this.sdk.paymentsApi();
    if (!api) return null;
    const { yandexPay } = await import('../../shop/hosts/yandexPay');
    return yandexPay(api, () => this.cloud?.flush());
  }

  /** The save goes now and the battle stops, except under an ad of ours (the battle is over then). */
  private hold(): void {
    void this.cloud?.flush();
    if (this.adOn) return;
    try {
      this.pauseListener?.();
    } catch {
      /* the game's problem, never the SDK's */
    }
  }

  private mute(): void {
    try {
      this.muteListener?.(this.paused || this.adOn);
    } catch {
      /* the game's problem, never the SDK's */
    }
  }
}
