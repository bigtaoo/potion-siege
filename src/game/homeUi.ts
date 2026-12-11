// What the home screen keeps between its builds (it is built again on each tap): the tab and
// panel open, the page fit it was laid out for, the notes on its buttons, the lineup's pick and
// the panels that open by themselves at most once. The Game owns one for the session.

import type { Container } from 'pixi.js';
import type { HeroKind } from '../sim/types';
import type { HomePanel, HomeTab } from '../view/Home';
import type { LiveBar, ShopView } from '../view/home/types';
import type { MenuFit } from '../view/viewport';

export class HomeUi {
  tab: HomeTab = 'battle';
  panel: HomePanel = null;
  /** The page size the home screen was last laid out for; a new one is a new layout. */
  menuFit: MenuFit | null = null;
  /** How the last buy or restore of the ad-free card went, on its strip until the tab changes. */
  storeNote: string | null = null;
  /** The web shop's paid cards (S21), built by the shop chunk once the host's catalog is in. */
  shop: ShopView | null = null;
  /** A reserve potion tapped on the lineup row, waiting for the one it replaces. */
  picked: HeroKind | null = null;
  /** The day the login panel last opened by itself. */
  loginShown = '';
  /** The consent panel opened by itself this session (once is enough; the settings have the switch). */
  consentShown = false;
  /** The consent panel opened on this visit home: the login waits for the next visit, so a new
   *  player never closes two panels before a battle. */
  consentVisit = false;
  /** How the last copy of the player ID went, shown on its button until the settings close. */
  idNote: 'copied' | 'failed' | null = null;
  /** The home screen's one-time pointer is on the potion's button (so leaving the tab ends it). */
  hintOnButton = false;
  /** The pointer's or the idle hint's hand, bobbed each frame (homeIdle.homeFrame). */
  hintHand: Container | null = null;
  /** The events' pill and the season pass's medal (S20), as the live chunk last worked them out. */
  live: LiveBar | null = null;
  /** Seconds since the pill's time was last put right: once a minute (live/homeLive.ts). */
  liveAt = 0;
}
