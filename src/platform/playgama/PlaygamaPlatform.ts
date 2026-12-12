// Playgama: the browser host plus the Bridge SDK for saves, ads, the platform's pause and sound
// switches, the lifecycle messages and its own telemetry (bridgeSink.ts). Built with `create()`,
// which waits (bounded) for Bridge and reads the save through it first. Adapted from D:\standing's
// client/src/platform/playgama/PlaygamaPlatform.ts.

import { PLAYER_KEY, type Sink } from '../../analytics/analytics';
import { PRIVACY_KEY } from '../../analytics/privacy';
import { BUILD, INVITE_KEY, LANG_KEY, NOTES_KEY, PROOF_KEY, REMINDERS_KEY, REMOTE_KEY, RESTART_KEY, SAVE_KEY } from '../../core/keys';
import { accountOwner, GUEST } from '../../save/saveCopies';
import { sendOnly } from '../../board/backedBoard';
import { bridgeBoard } from '../../board/bridgeBoard';
import { serverBoard } from '../../board/serverBoard';
import { keepSaves, vaultFor } from '../../save/saveKeeper';
import { MIRROR_KEY, SaveMirror } from '../../save/saveMirror';
import { SafeStore, type Payments, type Platform } from '../types';
import { openTab, WebPlatform } from '../web';
import { PlaygamaBridge } from './bridge';
import { BridgeSink, deviceFields } from './bridgeSink';
import { BridgeStore } from './bridgeStore';

/** Every key the game keeps in its store, read in one call at boot; our save copies and the side keys
 *  on its shelf too, since Playgama keeps games out of the browser's own storage (requirement 3.2.1). */
export const KEYS = [SAVE_KEY, LANG_KEY, PLAYER_KEY, PRIVACY_KEY, REMINDERS_KEY, MIRROR_KEY, REMOTE_KEY, PROOF_KEY, INVITE_KEY, NOTES_KEY, RESTART_KEY];

/** Our server's save copies are never read back here (3.2.1: saves load through Bridge only); they still
 *  go up, as the boards, friends, duels and purchases name the copy the server holds. */
const NO_READ = async (): Promise<null> => null;

/** Bridge's stand-ins for a page that is no portal: a developer's own preview and the QA tool. */
const TEST_PLATFORMS = new Set(['mock', 'qa_tool']);
/** Bridge's id for the sandbox, where an uploaded build plays before the catalog. */
const SANDBOX = 'playgama_sandbox';

export class PlaygamaPlatform extends WebPlatform implements Platform {
  /** 'web' on a test platform, so a preview never counts as a Playgama player. */
  override readonly name: string;
  /** The sandbox's CSP admits Playgama's own hosts only; the catalog may differ, so it stays on. */
  readonly collectorBlocked: boolean;
  /** Rule 1.2.4 (owner 2026-12-11): no play statistics, replays, beacons or remote config of ours;
   *  Bridge's telemetry is the game's. Saves, scores, proofs and purchases still go to our server. */
  readonly statsBlocked = true;
  /** Links to other sites (the privacy policy) only where the portal allows them (rule 1.2.6); the
   *  home screen then shows the policy's address as plain text. */
  override readonly openUrl: ((url: string) => void) | undefined;
  /** Bridge's device.type is desktop (rule 1.4.7: no key hints on a phone or tablet). */
  readonly keyboard?: boolean;
  readonly hostSink?: Sink;
  /** Bridge's store, or memory where Bridge never answered: never the browser's (3.2.1). */
  readonly shelf: SafeStore;
  private playing = false;
  /** game_ready has gone out; until then a gameplayStart only waits for it. */
  private ready = false;
  private startWaiting = false;
  private paused = false;
  private soundOff = false;
  private muteListener: ((muted: boolean) => void) | null = null;
  private pauseListener: (() => void) | null = null;
  /** Where the save was restored from at boot ('none': the host's own was the best). */
  private restored = 'none';
  /** Sends the save to Bridge (a purchase waits for it before it is consumed). */
  private readonly flushSaves: () => unknown;

  private constructor(
    private readonly bridge: PlaygamaBridge,
    saves: BridgeStore | null,
    doc: Document,
    win: Window,
  ) {
    super();
    const id = bridge.platformId();
    this.name = id && !TEST_PLATFORMS.has(id) ? 'playgama' : 'web';
    this.collectorBlocked = id === SANDBOX;
    this.openUrl = bridge.linksAllowed() ? openTab : undefined;
    const device = bridge.deviceType();
    if (device) this.keyboard = device === 'desktop';
    // without Bridge the game plays from memory: rule 3.2.1 keeps it out of the browser's storage
    this.storage = this.shelf = new SafeStore(saves);
    // only from the portal itself: a local preview and the QA tool stay out of its numbers
    if (this.name === 'playgama') this.hostSink = new BridgeSink(bridge, deviceFields(navigator.userAgent, navigator.maxTouchPoints || 0, bridge.deviceType()), BUILD);
    // the platform's pause (an overlay, the tab hidden) silences the game, stops a battle under
    // its pause panel, and the save goes to Bridge at once: a page on its way out may get no next tick
    bridge.onPause((paused) => {
      this.paused = paused;
      this.mute();
      if (!paused) return;
      void saves?.flush();
      try {
        this.pauseListener?.();
      } catch {
        /* the game's problem, never Bridge's */
      }
    });
    bridge.onMute((off) => {
      this.soundOff = off;
      this.mute();
    });
    const flush = () => saves?.flush();
    this.flushSaves = flush;
    doc.addEventListener('visibilitychange', () => void (doc.visibilityState === 'hidden' && flush()));
    win.addEventListener('pagehide', () => void flush());
  }

  static async create(bridge = new PlaygamaBridge(), doc: Document = document, win: Window = window): Promise<PlaygamaPlatform> {
    const ok = await bridge.init();
    const saves = ok ? await BridgeStore.create(bridge, KEYS) : null;
    const account = bridge.accountId();
    console.info(`[potion-siege] Playgama Bridge: ${ok ? bridge.platformId() : 'unavailable'}, save: ${saves ? 'bridge' : 'memory'}, ${account ? 'signed in' : 'guest'}`);
    const platform = new PlaygamaPlatform(bridge, saves, doc, win);
    // our own copies beside the host's store, per owner: a portal account or this browser's guest;
    // they live in its store as one more key, so they follow its account like the save (memory without Bridge)
    const mirror = new SaveMirror(platform.storage);
    const url = vaultFor(platform.collectorBlocked);
    const keeper = await keepSaves(platform.storage, account ? accountOwner(account) : GUEST, { url, get: NO_READ, mirror, doc, win });
    platform.storage = new SafeStore(keeper);
    // Bridge's boards are the only ones shown (its SaaS leaderboards, Playgama's players only; rule
    // 1.2.5 keeps ours off the page, the week's board too); every score also goes to ours, the
    // record of all hosts, except where the sandbox's CSP keeps it out
    platform.leaderboard = sendOnly(ok ? bridgeBoard(bridge) : null, serverBoard(url, keeper, platform.name, { shelf: platform.shelf }));
    if (keeper.restored) platform.restored = keeper.restored.adopted ? `${keeper.restored.source}-adopted` : keeper.restored.source;
    return platform;
  }

  /** Bridge's language alone, never the browser's (rule 3.4.2, owner 2026-12-11): without it the
   *  game speaks English. A language picked in the game's settings still comes first (boot.ts). */
  override languages(): string[] {
    const lang = this.bridge.language();
    return lang ? [lang] : [];
  }

  /** Which platform Bridge found and its version, whether the player is signed in to the portal
   *  and where the save came from (saveCopies.ts), for `session_start`. */
  sessionProps(): Record<string, string | boolean> {
    return { sdk: `${this.bridge.platformId() ?? 'none'}/${this.bridge.version() ?? '?'}`, signedIn: this.bridge.accountId() !== null, restored: this.restored };
  }

  override loaded(): void {
    if (this.ready) return;
    this.ready = true;
    this.bridge.send('game_ready');
    if (this.startWaiting) {
      this.startWaiting = false;
      this.gameplayStart();
    }
  }

  // only real changes reach the platform, and a start never goes out before game_ready
  override gameplayStart(): void {
    if (!this.ready) return void (this.startWaiting = true);
    if (this.playing) return;
    this.playing = true;
    this.bridge.send('gameplay_started');
  }

  override gameplayStop(): void {
    this.startWaiting = false;
    if (!this.playing) return;
    this.playing = false;
    this.bridge.send('gameplay_stopped');
  }

  override celebrate(): void {
    this.bridge.send('player_got_achievement');
  }

  /** Bridge's payments (S21), where the portal underneath sells; the adapter is in the shop chunk. */
  async payments(): Promise<Payments | null> {
    const api = this.bridge.paymentsApi();
    if (!api) return null;
    const { playgamaPay } = await import('../../shop/hosts/playgamaPay');
    return playgamaPay(api, this.flushSaves);
  }

  /** Hidden under an adblocker and where the platform has no rewarded ads. */
  override rewardedAvailable(): boolean {
    return this.bridge.rewardedSupported() && !this.bridge.hasAdblock();
  }

  /** An adblocker stops the ads the platform would play: the result screen says so. */
  adBlocked(): boolean {
    return this.bridge.isReady() && this.bridge.hasAdblock();
  }

  override rewarded(onStart: () => void): Promise<boolean> {
    return this.bridge.rewarded(onStart);
  }

  override midgame(onStart: () => void): Promise<void> {
    return this.bridge.interstitial(onStart);
  }

  /** The platform's sound switch and its pause both silence the game. */
  override onHostMute(listener: (muted: boolean) => void): void {
    this.muteListener = listener;
    this.mute();
  }

  /** The platform's pause opens the game's own: the player comes back to it and taps Resume. */
  onHostPause(listener: () => void): void {
    this.pauseListener = listener;
  }

  private mute(): void {
    try {
      this.muteListener?.(this.soundOff || this.paused);
    } catch {
      /* the game's problem, never Bridge's */
    }
  }
}
