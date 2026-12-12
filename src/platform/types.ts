import type { Sink } from '../analytics/analytics';
import type { Leaderboard } from '../board/types';

/** A key/value store that behaves like localStorage. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** What the game needs from the page it runs in (plain web or a portal). */
export interface Platform {
  /** Short id for telemetry, e.g. 'web' or 'crazygames'. */
  readonly name: string;
  storage: KeyValueStore;
  /** Where the game's side keys live (proofs waiting, an invite answered, friend notes, a fault
   *  restart): absent, the page's own storage; a host that keeps games out of it (Playgama, rule
   *  3.2.1) gives its store, or null for none. */
  readonly shelf?: KeyValueStore | null;
  /** Preferred languages, most preferred first. */
  languages(): string[];
  /** The game finished loading and can be played. */
  loaded(): void;
  gameplayStart(): void;
  gameplayStop(): void;
  /** A moment of joy, e.g. a victory. */
  celebrate(): void;
  /** Whether a rewarded ad can be offered right now. */
  rewardedAvailable(): boolean;
  /** Whether the host has rewarded ads at all, loaded or not; absent: as `rewardedAvailable`. */
  rewardedHosted?(): boolean;
  /** An adblocker keeps the host's rewarded ads off (CrazyGames); absent: never. */
  adBlocked?(): boolean;
  /** Plays a rewarded ad; true only if the player earned the reward. */
  rewarded(onStart: () => void): Promise<boolean>;
  /** Plays an interstitial at a natural break; resolves when it is over (or skipped). */
  midgame(onStart: () => void): Promise<void>;
  /** Called with the host's mute state now and whenever it changes. */
  onHostMute(listener: (muted: boolean) => void): void;
  /** Called whenever the host pauses the game (Playgama's pause_state_changed); absent: never. */
  onHostPause?(listener: () => void): void;
  /** The element the canvas fills (iOS: the screen inside its safe area); the window when absent. */
  readonly mount?: HTMLElement;
  /** The ad-free card for sale in the shop (iOS); absent where nothing is sold. */
  readonly store?: Store | null;
  /** Google's ad privacy options in the settings panel (iOS in the EEA/UK). */
  readonly adPrivacy?: AdPrivacy;
  /** Opens a web page outside the game, from a tap (the privacy policy in settings); absent
   *  where the host allows no outside links (CrazyGames, whose own policy covers its players). */
  readonly openUrl?: (url: string) => void;
  /** The player's country as the host knows it ('DE'), which decides whether the game asks
   *  before sending play statistics (analytics/privacy.ts); absent or null: the time zone decides. */
  country?(): string | null;
  /** What `session_start` adds about the host (CrazyGames: its app or a browser, Basic Launch). */
  sessionProps?(): Record<string, string | boolean>;
  /** Puts `text` on the clipboard, from a tap; false when the host refused. Absent where there is none. */
  copyText?(text: string): Promise<boolean>;
  /** A short buzz, `strong` for a big moment; absent where the device has none (desktops, iPhone
   *  browsers; the apps buzz through Capacitor's Haptics plugin, platform/nativeHaptics.ts). */
  readonly vibrate?: (strong: boolean) => void;
  /** A newer game the player can be asked to take (the iOS app's hot updates); absent elsewhere. */
  readonly updates?: AppUpdates;
  /** Local notifications (the iOS app's reminders, game/reminderBook.ts); absent where the host
   *  has none. */
  readonly notify?: Notifier | null;
  /** The host's page admits no request to our collector (Playgama's sandbox CSP): no play
   *  statistics, replays or beacons are sent there. */
  readonly collectorBlocked?: boolean;
  /** No play statistics, replays, launch beacons or remote config go to our collector, though saves,
   *  scores and purchases still may (Playgama's rule 1.2.5, owner 2026-12-11; statsOff below). */
  readonly statsBlocked?: boolean;
  /** Whether the host says the player is on a desktop, so has a keyboard (Playgama's device.type,
   *  rule 1.4.7); absent where it does not say, and the pointer decides (startup.ts pointerKind). */
  readonly keyboard?: boolean;
  /** The host's own telemetry, one more analytics sink (Playgama's Bridge events). */
  readonly hostSink?: Sink;
  /** The leaderboards the home screen shows (board/types.ts); absent or null: no board button. */
  leaderboard?: Leaderboard | null;
  /** The host's web purchases (Playgama, Yandex: src/shop/), loading the shop chunk's adapter;
   *  absent, or null once loaded, where the host sells nothing. */
  payments?(): Promise<Payments | null>;
}

/** One paid order as the host handed it back: our product id, the host's order id (or token,
 *  what consuming names) and the host's record of it, for our server to check (POST /iap). */
export interface PayOrder {
  product: string;
  order: string;
  proof: string;
}

/** A product the host sells, with its price as the host writes it ('$1.99', '149 YAN'). */
export interface PayItem {
  id: string;
  price: string;
}

/** A web host's purchases (S21, ref/design/s21-web-iap.md): every call resolves, never throws. */
export interface Payments {
  /** The host as our server knows it ('playgama', 'yandex'). */
  readonly host: string;
  /** Our products the host sells; [] while it cannot answer. */
  catalog(): Promise<PayItem[]>;
  /** The purchase sheet, from a tap: the paid order, or null (cancelled, failed). */
  buy(id: string, payload?: string): Promise<PayOrder | null>;
  /** Orders paid and not consumed, and the permanent products owned; null while the host cannot say. */
  orders(): Promise<PayOrder[] | null>;
  /** Marks a consumable order used, once it is granted and saved. */
  consume(o: PayOrder): Promise<boolean>;
  /** Sends the save to where the host keeps it and resolves once it went (or could not). */
  flush(): Promise<void>;
}

/** Hot updates of the game itself (docs/ios.md "Hot updates"), offered on the home screen (view/updatePrompt.ts). */
export interface AppUpdates {
  /** The update this device wants, or null: none, offline, or the manifest unreadable. */
  check(): Promise<UpdateOffer | null>;
}

export interface UpdateOffer {
  readonly version: string;
  /** Downloads it, reporting 0..1, then restarts the game into it. Rejects when that fails. */
  install(progress: (f: number) => void): Promise<void>;
}

/**
 * Local notifications booked on the device (docs/ios.md "Reminders"). The permission is the
 * system's: 'unknown' until asked, and asked only from a tap of the player's.
 */
export interface Notifier {
  status(): 'unknown' | 'on' | 'off';
  /** The system's permission sheet, from a tap; resolves with the answer. */
  ask(): Promise<'on' | 'off'>;
  /** Books one at `at` (ms since 1970), replacing the one with the same id; ignored unless on. */
  schedule(id: string, at: number, title: string, body: string): void;
  cancel(id: string): void;
  /** Called whenever the permission changes (the settings redraw their switch). */
  onChange?: () => void;
}

/**
 * The one purchase, the ad-free card (docs/ios.md "The ad-free card"): with it, rewarded offers
 * pay at once with no ad and no interstitial plays. Ownership is the store's; the last answer is
 * kept, so an offline launch already knows.
 */
export interface Store {
  /** The card's price as the storefront writes it ('US$3.99', '3,99 €'); null while the store
   *  has not answered, or cannot sell it (offline, purchases blocked). */
  price(): string | null;
  owned(): boolean;
  /** Apple's purchase sheet, from a tap; 'pending' while Ask to Buy waits for a parent. */
  buy(): Promise<'owned' | 'cancelled' | 'pending' | 'failed'>;
  /** Restore purchases, from a tap: whether the card was found. */
  restore(): Promise<'owned' | 'none' | 'cancelled' | 'failed'>;
}

/** A privacy options form the ad host requires a way back to (Google's UMP in the EEA/UK). */
export interface AdPrivacy {
  /** Whether settings should show the button. */
  offered(): boolean;
  open(): void;
}

/** Storage that never throws: falls back to memory when the real one does. */
export class SafeStore implements KeyValueStore {
  private readonly memory = new Map<string, string>();

  constructor(private readonly inner: KeyValueStore | null) {}

  getItem(key: string): string | null {
    try {
      const v = this.inner?.getItem(key);
      if (typeof v === 'string') return v;
    } catch {
      /* fall through to memory */
    }
    return this.memory.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.memory.set(key, value);
    try {
      this.inner?.setItem(key, value);
    } catch {
      /* memory keeps it for this session */
    }
  }
}

/** Nothing of play statistics goes to our collector from this host: its page blocks the collector,
 *  or the host wants only the uploads (`statsBlocked`). */
export const statsOff = (p: Pick<Platform, 'collectorBlocked' | 'statsBlocked'>): boolean => !!(p.collectorBlocked || p.statsBlocked);
