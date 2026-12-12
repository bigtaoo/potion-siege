// The home screen between battles, in the alchemist's-workshop look: a top bar with the daily
// login, the daily tasks and the crystals, five tabs (potions, workshop, battle, codex, shop)
// and the daily login reward, the daily tasks, the settings and a hero's milestones as panels
// over it. Each tab and panel is built in home/ (the codex in codex/); this puts them together.
// Laid out on the whole screen: a portrait page with the tabs along the bottom, or on a wide
// (desktop) screen a landscape page with the tabs down the left side. Built afresh after every
// purchase, claim or resize. Its own chunk: Home.ts loads it (loadHome) and is what the game imports.

import { Container } from 'pixi.js';
import type { MetaSave } from '../sim/meta';
import type { HeroKind } from '../sim/types';
import { buildCodex, enemyPanel, isEnemy, scrollFeats, scrollForms } from './codex';
import { workshopRoom } from './kit';
import { homeDots } from './homeDots';
import type { MenuFit } from './viewport';
import { battleTab } from './home/battleTab';
import { boardPanel } from './home/boardPanel';
import { challengePanel } from './home/challengePanel';
import { chaptersPanel, scrollChapters } from './home/chaptersPanel';
import { comfortPanel } from './home/comfortPanel';
import { consentPanel } from './home/consentPanel';
import { frame } from './home/frame';
import { heroPanel } from './home/heroPanel';
import { talentPanel } from './home/talentPanel';
import { runePanel } from './home/runePanel';
import { rebrewPanel } from './home/rebrewPanel';
import { weekPanel } from './home/weekPanel';
import { endlessOpen } from '../sim/endless';
import { welcomeOn } from '../sim/welcome';
import { languagePanel } from './home/languagePanel';
import { loginPanel } from './home/loginPanel';
import { nav, NAV, RAIL, TOP } from './home/nav';
import { potionsTab, scrollPotions } from './home/potionsTab';
import { settingsPanel } from './home/settingsPanel';
import type { Area } from './home/shared';
import { shopTab } from './home/shopTab';
import { scrollShop, webShop } from './home/shopPaid';
import { tasksPanel } from './home/tasksPanel';
import { barEnd, topBar } from './home/topBar';
import type { HomeActions, HomeExtras, HomePanel, HomeTab } from './home/types';
import { remindPanel } from './home/remindPanel';
import { welcomePanel } from './home/welcomePanel';
import { workshopTab } from './home/workshopTab';
import { chestsPanel } from './home/chestsPanel';

/** `picked`: a reserve potion tapped on the potions tab's lineup strip, waiting for the one it replaces; `ads`:
 *  a rewarded ad can be offered; `hint`: the potion whose upgrade the one-time pointer is after
 *  (a hand on the potions tab, then on that potion's button). */
/** The guide's hand and line (home/guideMark.ts and what places them), drawn on a home built by
 *  this chunk: Home.ts hands them out (guideDrawing). */
export { guideMark } from './home/guideMark';
export { dockRoom, docks, lineRoom } from './home/guideDock';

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
  const root = new Container();
  const { w, h, wide } = fit;
  const left = wide ? RAIL : 0;
  root.addChild(workshopRoom(w, h, left));
  // under the wide page's bigger top bar
  const top = wide ? TOP + 20 : TOP;
  // the room the guide's line at a tab waits in, by the bar (home/guideDock.ts)
  const dock = extras.dock ?? 0;
  const area: Area = wide
    ? { x: left + dock, y: top, w: w - left - dock, h: h - top, wide }
    : { x: left, y: top, w: w - left, h: h - NAV - dock - top, wide };
  // the red-dot rules are in nudges.ts and homeDots.ts; never on the tab already open
  const dots = homeDots(m, today, tab, hint !== null || !!extras.guiding);
  if (tab === 'battle') battleTab(root, m, act, area, today, dots.battle, extras.rack, extras.lineRoom, ads, extras.live?.pill);
  else if (tab === 'potions') potionsTab(root, m, act, area, picked, hint);
  else if (tab === 'workshop') workshopTab(root, m, act, area);
  else if (tab === 'codex') {
    const bar = left + barEnd(m, wide, !!extras.board, !!extras.live?.medal);
    root.addChild(buildCodex(m, { ...area, bar }, act.claimTier, act.panel));
  }
  else if (extras.shop) webShop(root, m, act, area, today, ads, ads || !!extras.adsHosted, extras.shop);
  else shopTab(root, m, act, area, today, ads, ads || !!extras.adsHosted, extras.adFree ?? null);
  // the achievements are sorted afresh, and every list opens from the top, when its tab is opened again
  if (tab !== 'codex') {
    scrollFeats();
    scrollForms();
  }
  if (tab !== 'potions') scrollPotions();
  if (tab !== 'shop') scrollShop();
  if (panel !== 'chapters') scrollChapters();
  topBar(root, m, act, left, w, wide, dots, !!extras.board, extras.live?.medal);
  nav(root, act, tab, fit, { ...dots, [tab]: false }, hint !== null && tab !== 'potions' && !panel);
  if (panel === 'login') root.addChild(loginPanel(m, act, today, fit));
  else if (panel === 'welcome') root.addChild(welcomePanel(m, act, today, fit));
  else if (panel === 'remind') root.addChild(remindPanel(act, fit));
  else if (panel === 'tasks') root.addChild(tasksPanel(m, act, fit, extras.live?.medal && welcomeOn(m) ? { dot: dots.welcome } : undefined));
  else if (panel === 'settings') root.addChild(settingsPanel(m, act, fit, !!extras.privacy, !!extras.policy, extras.data ?? null, !!extras.vibrate, extras.remind ?? null));
  else if (panel === 'comfort') root.addChild(comfortPanel(m, act, fit, !!extras.keys));
  else if (panel === 'privacy') root.addChild(consentPanel(act, fit, !!extras.policy));
  else if (panel === 'language') root.addChild(languagePanel(act, fit));
  else if (panel === 'challenge') root.addChild(challengePanel(m, act, today, ads, fit));
  else if (panel === 'chapters') root.addChild(chaptersPanel(m, act, fit));
  else if (panel === 'board') root.addChild(boardPanel(act, fit, extras.board ?? { tabs: [], tab: 'endless', page: 'offline' }));
  else if (panel === 'rebrew' || panel === 'rebrewSure') root.addChild(rebrewPanel(m, act, fit, panel === 'rebrewSure'));
  else if (panel === 'chests') root.addChild(chestsPanel(m, act, today, ads, ads || !!extras.adsHosted, fit));
  else if (panel === 'week') root.addChild(weekPanel(m, act, today, endlessOpen(m), fit));
  else if (panel?.startsWith('talents_')) root.addChild(talentPanel(m, act, panel.slice(8) as HeroKind, fit));
  else if (panel?.startsWith('runes_')) root.addChild(runePanel(m, act, panel.slice(6) as HeroKind, fit));
  else if (panel) root.addChild(isEnemy(panel) ? enemyPanel(m, panel, (title, ph) => frame(act, title, ph, fit)) : heroPanel(m, act, panel as HeroKind, fit));
  return root;
}
