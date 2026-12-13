// The home screen as the game sees it. Its tabs, panels and the codex (homeBuild.ts and what it
// imports) are a chunk of their own, so the first battle does not download them: boot() loads them
// up front for a returning player (whose game opens on the home screen) and after the first frame
// for everyone else. Asked for a home before then (a very slow line), buildHome gives the bare
// workshop room and loadHome() says so, so the caller can build it again.

import { Container } from 'pixi.js';
import type { MetaSave } from '../sim/meta';
import type { HeroKind } from '../sim/types';
import { workshopRoom } from './kit';
import type { MenuFit } from './viewport';
import { RAIL } from './home/nav';
import type { HomeActions, HomeExtras, HomePanel, HomeTab } from './home/types';

export { HOME_TABS } from './home/types';
export type { HomeActions, HomeExtras, HomePanel, HomeTab, PlayData } from './home/types';

type Build = typeof import('./homeBuild');

let built: Build | null = null;
let loading: Promise<Build> | null = null;
/** A bare room went on screen while the code was still on its way. */
let stale = false;

/** The chunk, fetched once; a failed fetch is tried again next time. */
function fetchHome(): Promise<Build> {
  return (loading ??= import('./homeBuild').then(
    (m) => (built = m),
    (err: unknown) => {
      loading = null;
      throw err;
    },
  ));
}

/** Builds the screen again (the app's refresh) when the code comes in after a bare room. */
let onLate: (() => void) | null = null;
/** How long a bare room waits before it asks again for code that failed to come. */
export const HOME_RETRY_MS = 3000;
let asking = false;

/** `fn` runs when the home screen's code comes in after a bare room went up for it. */
export function whenHomeLate(fn: () => void): void {
  onLate = fn;
}

/** Fetches the code for a bare room on screen: builds the screen again once it is in, and asks
 *  again every HOME_RETRY_MS while it fails. */
function askLate(): void {
  if (asking) return;
  asking = true;
  fetchHome().then(
    () => {
      asking = false;
      if (stale && onLate) {
        stale = false;
        onLate();
      }
    },
    () => {
      asking = false;
      if (stale) setTimeout(askLate, HOME_RETRY_MS);
    },
  );
}

/** Fetches the home screen's code; true when a bare room was shown meanwhile. */
export async function loadHome(): Promise<boolean> {
  await fetchHome();
  const was = stale;
  stale = false;
  return was;
}

/** The guide's hand and line (home/guideMark.ts, home/guideDock.ts), which come with the home
 *  screen's code: null before it is in, when a bare room has nothing to point at anyway. */
export function guideDrawing(): Pick<Build, 'guideMark' | 'docks' | 'dockRoom' | 'lineRoom'> | null {
  return built;
}

/** `picked`: a reserve potion tapped on the potions tab's lineup strip, waiting for the one it replaces; `ads`:
 *  a rewarded ad can be offered; `hint`: the potion whose upgrade the one-time pointer is after
 *  (a hand on the potions tab, then on that potion's button). */
export function buildHome(
  m: MetaSave,
  act: HomeActions,
  tab: HomeTab,
  panel: HomePanel,
  today: string,
  fit: MenuFit,
  picked: HeroKind | null = null,
  ads = false,
  hint: HeroKind | null = null,
  extras: HomeExtras = {},
): Container {
  if (built) return built.buildHome(m, act, tab, panel, today, fit, picked, ads, hint, extras);
  stale = true;
  askLate();
  const root = new Container();
  root.addChild(workshopRoom(fit.w, fit.h, fit.wide ? RAIL : 0));
  return root;
}
