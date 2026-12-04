// CrazyGames: cloud saves through the SDK's data module (local for guests), the portal's
// loading and gameplay hooks, and its ads. Adapted from D:\standing's CrazyGamesPlatform.

import { accountOwner, GUEST } from '../../save/saveCopies';
import { serverBoard } from '../../board/serverBoard';
import { keepSaves, vaultFor } from '../../save/saveKeeper';
import { WebPlatform } from '../web';
import { SafeStore, type KeyValueStore, type Platform } from '../types';
import { CrazyGamesSdk } from './sdk';

/** The data module throws (dataModuleDisabled) when Progress Save is off in the submission;
 *  the save then stays in localStorage instead of only in memory. */
function readable(store: KeyValueStore): boolean {
  try {
    store.getItem('mb.save');
    return true;
  } catch {
    return false;
  }
}

export class CrazyGamesPlatform extends WebPlatform implements Platform {
  /** 'web' when the SDK says `local` (a developer's own machine), so tests there never count
   *  as CrazyGames players. */
  override readonly name: string;
  /** CrazyGames allows no links out of the game, and its own privacy policy covers its players. */
  override readonly openUrl = undefined;
  private playing = false;
  private adblock = false;
  /** loadingStop has gone out; until then a gameplayStart only waits for it. */
  private loadingDone = false;
  private startWaiting = false;
  private signedIn = false;
  /** Where the save was restored from at boot ('none': the portal's own was the best). */
  private restored = 'none';

  private constructor(private readonly sdk: CrazyGamesSdk) {
    super();
    this.name = sdk.environment() === 'local' ? 'web' : 'crazygames';
    const store = sdk.dataStore();
    if (store && readable(store)) this.storage = new SafeStore(store);
  }

  /** Waits (bounded) for the SDK, because its data module only exists after init, then puts our
   *  own copies of the save beside the portal's (saveKeeper.ts), per CrazyGames account or guest. */
  static async create(sdk = new CrazyGamesSdk(), doc: Document = globalThis.document, win: Window = globalThis.window): Promise<CrazyGamesPlatform> {
    await sdk.init();
    sdk.loadingStart();
    const platform = new CrazyGamesPlatform(sdk);
    const [adblock, token] = await Promise.all([sdk.hasAdblock(), sdk.userToken()]);
    const account = await sdk.userId(token);
    platform.adblock = adblock;
    platform.signedIn = account !== null;
    const url = vaultFor(false);
    const keeper = await keepSaves(platform.storage, account ? accountOwner(account, 'cg') : GUEST, { url, doc, win, cg: account ? token : null });
    platform.storage = new SafeStore(keeper);
    platform.leaderboard = serverBoard(url, keeper, platform.name);
    if (keeper.restored) platform.restored = keeper.restored.adopted ? `${keeper.restored.source}-adopted` : keeper.restored.source;
    return platform;
  }

  override languages(): string[] {
    const locale = this.sdk.locale();
    return locale ? [locale] : super.languages();
  }

  /** `app`: where the portal runs the game (a browser or one of its own apps); `basic`: no ads
   *  yet (Basic Launch); `signedIn` to a CrazyGames account; `restored`: where the save came from
   *  (saveCopies.ts). Only the last off the portal. */
  sessionProps(): Record<string, string | boolean> {
    if (!this.sdk.isEnabled()) return { restored: this.restored };
    const app = this.sdk.applicationType();
    return { ...(app ? { app } : {}), basic: !this.sdk.adsAllowed(), signedIn: this.signedIn, restored: this.restored };
  }

  /** The portal's country, which decides whether the game asks before sending play statistics. */
  country(): string | null {
    return this.sdk.countryCode();
  }

  override loaded(): void {
    if (this.loadingDone) return;
    this.loadingDone = true;
    this.sdk.loadingStop();
    if (this.startWaiting) {
      this.startWaiting = false;
      this.gameplayStart();
    }
  }

  // the portal reads repeated starts or stops as noise, so only real changes reach it; and a
  // start never goes out before loadingStop (it is sent right after it instead)
  override gameplayStart(): void {
    if (!this.loadingDone) {
      this.startWaiting = true;
      return;
    }
    if (this.playing) return;
    this.playing = true;
    this.sdk.gameplayStart();
  }

  override gameplayStop(): void {
    this.startWaiting = false;
    if (!this.playing) return;
    this.playing = false;
    this.sdk.gameplayStop();
  }

  override celebrate(): void {
    this.sdk.happytime();
  }

  /** Hidden under an adblocker; in Basic Launch (no ads) the reward is simply granted, so an
   *  adblocker changes nothing there. */
  override rewardedAvailable(): boolean {
    return this.sdk.isEnabled() && !this.adBlocked();
  }

  /** An adblocker stops the ads the portal would play: the result screen says so instead of
   *  just leaving the offers out. */
  adBlocked(): boolean {
    return this.sdk.isEnabled() && this.adblock && this.sdk.adsAllowed();
  }

  override async rewarded(onStart: () => void): Promise<boolean> {
    if (!this.sdk.adsAllowed()) return true;
    return this.sdk.requestAd('rewarded', { adStarted: onStart });
  }

  override async midgame(onStart: () => void): Promise<void> {
    if (!this.sdk.isEnabled() || !this.sdk.adsAllowed()) return;
    await this.sdk.requestAd('midgame', { adStarted: onStart });
  }

  override onHostMute(listener: (muted: boolean) => void): void {
    this.sdk.onMuteChange(listener);
  }
}
