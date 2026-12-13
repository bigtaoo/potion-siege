// What the home screen is built from besides the save: its tabs and panels, what a tap on it
// asks the game to do, and what only some hosts have.

import type { Container } from 'pixi.js';
import type { BoardId, BoardPage } from '../../board/types';
import type { Locale } from '../../i18n';
import type { TrackId } from '../../sim/achievements';
import type { PerkId } from '../../sim/rebrew';
import type { TalentPick } from '../../sim/talents';
import type { RuneAt } from '../../sim/runeRoll';
import type { WeekTaskId } from '../../sim/week';
import type { WorkshopId } from '../../sim/meta';
import type { EnemyKind, HeroKind } from '../../sim/types';
import type { SoundSwitch } from '../soundSwitches';
import type { VolumeSet } from '../volumeRow';

export type HomeTab = 'potions' | 'workshop' | 'battle' | 'codex' | 'shop';
export const HOME_TABS: readonly HomeTab[] = ['potions', 'workshop', 'battle', 'codex', 'shop'];
/** What a tap in the rune panel does to the rune it points at. */
export type RuneOp = 'fit' | 'off' | 'refine' | 'dismantle';

/** The pages beside the privacy policy on p.gamestao.com (public/terms.html, public/imprint.html). */
export type LegalPage = 'terms' | 'imprint';

export type HomePanel = 'login' | 'welcome' | 'remind' | 'tasks' | 'settings' | 'comfort' | 'language' | 'challenge' | 'chapters' | 'privacy' | 'board' | 'rebrew' | 'rebrewSure' | 'week' | 'chests' | HeroKind | EnemyKind | `talents_${HeroKind}` | `runes_${HeroKind}` | null;

export interface HomeActions {
  tab(tab: HomeTab): void;
  panel(p: HomePanel): void;
  /** The claims pass the button tapped, where their crystals fly from. */
  claimLogin(at: Container): void;
  /** Today's welcome week gift. */
  claimWelcome(at: Container): void;
  claimTask(index: number, at: Container): void;
  /** The bonus for claiming all of today's tasks. */
  claimBonus(at: Container): void;
  /** The next tier of an achievement track; null claims every tier reached. */
  claimTier(id: TrackId | null, at: Container): void;
  stage(delta: number): void;
  /** A stage tile on the chapters panel was tapped. */
  pickStage(stage: number): void;
  /** The battle tab's normal / hard switch; false when no chapter's hard mode is open. */
  hardMode(on: boolean): boolean;
  /** A finished chapter's one-time chest. */
  claimChapter(chapter: number, at: Container): void;
  /** The star chests a chapter's stars have reached (starChest.ts). */
  claimStarChest(chapter: number, at: Container): void;
  hero(kind: HeroKind): void;
  /** Buys the cards `kind` is missing for its next level with shards (sim/chests.ts). */
  fillCards?(kind: HeroKind): void;
  /** The shop's daily rewarded ad for a silver chest. */
  adChest?(): void;
  /** A talent card tapped (sim/talents.ts): -1 takes the tier's pick back. */
  talent(kind: HeroKind, tier: number, pick: TalentPick): void;
  /** Without `op`, opens `kind`'s runes once their words are fetched (game/runeFlow.ts); with it,
   *  the rune at `at` fitted on `kind`, taken off, refined or dismantled (sim/runeRoll.ts). One tap
   *  for both, so the main chunk holds one fetch of the runes' flow. */
  rune?(kind: HeroKind, op?: RuneOp, at?: RuneAt): void;
  /** A potion on the potions tab's lineup strip was tapped. */
  lineup(kind: HeroKind): void;
  workshop(id: WorkshopId): void;
  claimChest(at: Container): void;
  /** The shop's rewarded ad for crystals. */
  watchAd(): void;
  /** Buys a locked potion early. */
  unlock(kind: HeroKind): void;
  play(): void;
  /** Today's challenge: the free attempt, and the one a rewarded ad buys. */
  challenge(): void;
  challengeAd(): void;
  /** An endless run. */
  endless(): void;
  /** Pours the campaign back for essence (sim/rebrew.ts), after the panel's second tap. */
  rebrew(): void;
  /** Buys the next level of a lasting perk with essence. */
  perk(id: PerkId): void;
  /** A weekly task's crystals (sim/week.ts). */
  claimWeek(id: WeekTaskId, at: Container): void;
  /** Empties the brewing rack (sim/rack.ts) into the crystals. */
  rack(at: Container): void;
  /** Sweeps the chosen stage (sim/sweep.ts): a free sweep, else the rewarded ad for one more. */
  sweep(at: Container): void;
  /** Flips a switch: music, sound effects, screen shake or vibration. */
  sound(which: SoundSwitch): void;
  /** Sets the music or sound effects volume from its slider. */
  volume: VolumeSet;
  /** A language picked on the language panel. */
  language(locale: Locale): void;
  /** The ad-free card: Apple's purchase sheet, and Restore. */
  buyAdFree(): void;
  restoreAdFree(): void;
  /** A web shop card's price tapped (S21): the host's purchase sheet for product `id`. */
  buyItem?(id: string): void;
  /** The web shop's Restore purchases. */
  restoreItems?(): void;
  /** Google's ad privacy options form. */
  adPrivacy(): void;
  /** Our privacy policy, in the browser. */
  privacyPolicy(): void;
  /** Our terms of service or imprint, in the browser (legalLinks.ts). */
  legalPage?(page: LegalPage): void;
  /** The player's answer on sending play statistics: the consent panel, or the settings switch. */
  shareData(on: boolean): void;
  /** Puts the player ID on the clipboard. */
  copyId(): void;
  /** The reminders: the card's answer, or the settings switch. */
  remind(on: boolean): void;
  /** The leaderboard panel's endless / stars switch. */
  boardTab(board: BoardId): void;
  /** The leaderboard panel's friends and duels; absent where there are none (Yandex, no collector). */
  social?(): void;
  /** The events panel or the season pass's (S20), from the battle tab's pill or the bar's medal. */
  live?(which: 'events' | 'pass'): void;
}

/** The iOS app's reminders: 'blocked' when refused in the phone's settings. */
export type RemindState = 'on' | 'off' | 'blocked';

/** What only some hosts have: the ad-free card for sale (iOS), Google's ad privacy options and
 *  a link out to our privacy policy (not on CrazyGames). */
/** One card of the web shop (S21), its words already in the player's language (shop chunk). */
export interface ShopCard {
  id: string;
  title: string;
  line: string;
  /** The host's price; null while it has not said (the button shows … and takes no tap). */
  price: string | null;
  owned: boolean;
  /** The bigger packs' extra, '+20%'. */
  tag?: string;
}

/** The web shop's paid cards (S21): none of it drawn where the host sells nothing. */
export interface ShopView {
  /** The paid cards' panel's title. */
  head: string;
  starter: ShopCard | null;
  gems: ShopCard[];
  noAds: ShopCard | null;
  /** A purchase is under way: the cards take no taps. */
  busy: boolean;
  /** How the last purchase or restore went. */
  note: string | null;
  restore: string;
}

export interface HomeExtras {
  /** The web shop's paid cards (S21), as the shop chunk last worked them out. */
  shop?: ShopView | null;
  /** `price` null while the store cannot sell; `note` how the last buy or restore went. */
  adFree?: { price: string | null; owned: boolean; note: string | null };
  /** The host has rewarded ads, loaded or not: the shop's ad card then waits for one. */
  adsHosted?: boolean;
  privacy?: boolean;
  policy?: boolean;
  /** A desktop pointer, so a keyboard: the play and access panel lists the keys. */
  keys?: boolean;
  /** The device can vibrate: the settings get the vibration switch. */
  vibrate?: boolean;
  /** Play statistics: the settings switch and the player ID. */
  data?: PlayData;
  /** The home guide points at something (game/homeGuide.ts): the red dots wait. */
  guiding?: boolean;
  /** Room (units) the page leaves by the bar of tabs for the guide's line at a tab: a strip over
   *  a portrait bar, a column right of a wide page's rail (guideDock.ts). */
  dock?: number;
  /** Room (units) the wide battle tab leaves over the commander's head for the guide's line. */
  lineRoom?: number;
  /** The reminders' switch, where the host has notifications. */
  remind?: RemindState;
  /** The leaderboards, where the host has them (board/types.ts). */
  board?: BoardView;
  /** The brewing rack once it is open: what emptying it pays now, and whether it is full. */
  rack?: { fill: number; full: boolean };
  /** The events' pill and the season pass's medal, once the live chunk worked them out. */
  live?: LiveBar;
}

/** The live chunk's entries on the home screen (S20), its words already in the player's language:
 *  the soonest event's name and time on the battle tab, the pass's level on the top bar. */
export interface LiveBar {
  pill?: { text: string; dot: boolean };
  medal?: { name: string; level: number; dot: boolean };
}

/** What the leaderboard panel shows: the board picked, and its page, or where it is at. */
export interface BoardView {
  /** The boards to switch between (the host's `Leaderboard.boards`). */
  tabs: readonly BoardId[];
  tab: BoardId;
  page: BoardPage | 'loading' | 'offline';
}

/** What the settings show of the play statistics (analytics/privacy.ts). */
export interface PlayData {
  sending: boolean;
  /** The install id a request to see or delete data names; null while none is stored. */
  id: string | null;
  /** Whether the host has a clipboard to copy it to. */
  copy: boolean;
  /** How the last copy went. */
  note: 'copied' | 'failed' | null;
}
