// The home screen built over an idle battle: the panels that open by themselves (consent,
// welcome gifts, login), the upgrade pointer, the guide's and the idle hand, and what each of its
// buttons does.

import type { Game } from '../app';
import { moveVolume } from './volumeActions';
import { CONSENT_AFTER_RUNS } from '../analytics/privacy';
import { t } from '../i18n';
import { claimAllTiers, claimTier } from '../sim/achievements';
import { paceHeld } from '../sim/buyPace';
import { openChapterChest } from '../sim/chapters';
import { canClaimLogin, claimBonus, claimLogin, claimTask, rollDay } from '../sim/daily';
import { isOn } from '../sim/killSwitch';
import { buyHero, buyUnlock, buyWorkshop, claimChest } from '../sim/meta';
import { openStarChests } from '../sim/starChest';
import { setHardMode, stageOpen, stepStage } from '../sim/stars';
import { claimRack, rackFill, rackFull, rackOpen, startRack } from '../sim/rack';
import { buildHome, guideDrawing, type HomeExtras, type HomePanel } from '../view/Home';
import { loginPops, markSeen, upgradeHintKind } from '../view/nudges';
import { flipSwitch } from '../view/soundSwitches';
import { legalUrl } from '../view/home/legalLinks';
import { fitMenu } from '../view/viewport';
import { boardView, fetchBoard, submitScores } from './boardFlow';
import { hidesOurs } from '../board/backedBoard';
import { buy, buyAdFree, claimed, hintDone, language, lineup, restoreAdFree, shopAd } from './homeActions';
import { drawGuide, guideActs, guideAim, guideSkip } from './homeGuide';
import { homeFrame as idleFrame, idleActs, idleHome } from './homeIdle';
import { challengeAd, playChallenge, playEndless } from './modes';
import { reminderBook } from './reminderBook';
import { claimWelcomeGift, enterHome, remindAnswer, welcomePops, welcomeVisit } from './returnHooks';
import { beginTutorial } from './tutorialFlow';
import { setTalent } from '../sim/talents';
import { doClaimWeek, doPerk, doRebrew } from './alchemyActions';
import { revealWaiting } from './rewardFlow';
import { pointerKind } from './startup';
import { applyAccess } from '../view/access';
import { lazyChunk } from '../core/lazyChunk';
import { social, socialQuiet } from '../social/lazy';
import { shop as shopChunk } from '../shop/lazy';
import { live as liveChunk, LIVE_FROM, liveQuiet } from '../live/lazy';

/** The home screen over an idle battle of the chosen stage; the login reward opens by itself
 *  the first time each day it can be claimed. */
export function home(g: Game, panel: HomePanel = null): void {
  const today = g.today();
  rollDay(g.save, today);
  // the brewing rack starts brewing the first time it is open (and again after the clock went back)
  if (startRack(g.save, g.now().getTime())) g.store();
  const entering = !g.flow.home;
  if (entering) {
    // a friend's invite link (?payload=f-CODE, or CrazyGames', which its chunk reads) asks once a copy of the save is on our server
    if (/payload=f-/.test(String(globalThis.location)) || g.platform.name === 'crazygames') {
      socialQuiet((m) => m.inviteAsk(g));
    }
    g.homeUi.consentVisit = false;
    enterHome(g);
    reminderBook(g)?.sync();
    submitScores(g);
    // the events and the season pass (S20): ended ones paid out, then the pill and the medal
    if (g.save.cleared >= LIVE_FROM && !g.autoplay) liveQuiet((m) => m.liveEnter(g));
  }
  // the play statistics question, from the first home screen on (never in the first battle,
  // which starts live), ahead of the login reward
  if (panel === null && g.privacy.asking() && g.save.runs >= CONSENT_AFTER_RUNS && !g.autoplay && !g.homeUi.consentShown) {
    panel = 'privacy';
    g.homeUi.consentShown = true;
    g.homeUi.consentVisit = true;
  }
  // the welcome week's gift, from the first home screen after a battle, once a day
  if (panel === null && !g.homeUi.consentVisit && welcomePops(g, today)) panel = 'welcome';
  // not between the first battles: once a few runs are in, the first time each day, and not
  // on the visit the consent or welcome panel opened (consent keeps its place: events wait for
  // its answer)
  if (panel === null && !g.homeUi.consentVisit && !welcomeVisit(g) && loginPops(g.save) && canClaimLogin(g.save, today) && g.homeUi.loginShown !== today) {
    panel = 'login';
    g.homeUi.loginShown = today;
    g.analytics.track('dialog', { id: 'login', action: 'open', auto: true, run: g.save.runs });
  }
  // the reminders' card, once after a battle, on a visit nothing else opened by itself
  if (panel === null && entering && reminderBook(g)?.offer()) panel = 'remind';
  if (entering) g.analytics.track('home_view', { tab: g.homeUi.tab, from: 'enter', run: g.save.runs });
  g.newBattle(null);
  g.homeUi.panel = panel;
  g.overlay.hide();
  const fit = fitMenu(g.app.screen.width, g.app.screen.height);
  g.homeUi.menuFit = fit;
  g.menu.scale.set(fit.scale);
  g.flow.go(panel ? 'panel' : 'home');
  // a potion a stage unlocked: its reveal over the page, coming home (the card chests waiting
  // open once it is over, homeFrame)
  if (entering) revealWaiting(g);
  g.menu.removeChildren().forEach((c) => c.destroy({ children: true }));
  // what the open tab offers puts its red dot out (view/nudges.ts)
  if (g.homeUi.tab !== 'battle' && markSeen(g.save, g.homeUi.tab, today)) g.store();
  // the guide of the first three home screens (homeGuide.ts), else the one-time pointer at a
  // potion upgrade until the player has seen its button
  const aim = guideAim(g, panel, g.homeUi.tab, today);
  const hint = g.autoplay || panel ? null : aim ? aim.hint : upgradeHintKind(g.save);
  if (hint) g.analytics.first(g.homeUi.tab === 'potions' ? 'hint_upgrade_button' : 'hint_upgrade_tab', { run: g.save.runs });
  g.homeUi.hintOnButton = !!hint && g.homeUi.tab === 'potions';
  // a line at a tab of the bar waits in room the page leaves by the bar (view/home/guideDock.ts,
  // in the home chunk: none in a bare room)
  const draw = guideDrawing();
  const dock = draw && aim?.text && draw.docks(aim.target, aim.text, panel) ? draw.dockRoom(aim.text, fit) : 0;
  const lined = fit.wide && !dock && !panel && g.homeUi.tab === 'battle' && aim?.target && aim.text;
  const lineSpace = draw && lined ? draw.lineRoom(lined) : 0;
  const build = (room: number, line: number) => g.menu.addChild(buildHome(g.save, idleActs(g, guideActs(g, {
    tab: (tab) => {
      if (g.homeUi.hintOnButton && tab !== 'potions') hintDone(g, false);
      g.homeUi.tab = tab;
      g.homeUi.picked = null;
      g.homeUi.storeNote = null;
      g.analytics.track('home_view', { tab, from: 'tab', run: g.save.runs });
      home(g);
      // the web shop's cards: … at once, then the host's prices (shop/entry.ts)
      if (tab === 'shop' && g.platform.payments) shopChunk((m) => m.open(g));
    },
    panel: (p) => {
      const old = panel;
      if ((old === 'login' || old === 'tasks') && p !== old) g.analytics.track('dialog', { id: old, action: 'close', run: g.save.runs });
      if ((p === 'login' || p === 'tasks') && p !== old) g.analytics.track('dialog', { id: p, action: 'open', auto: false, run: g.save.runs });
      if (p === 'board' && old !== 'board') fetchBoard(g, boardView(g)?.tab ?? 'endless', () => home(g, 'board'));
      home(g, p);
    },
    boardTab: (b) => {
      fetchBoard(g, b, () => home(g, 'board'));
      home(g, 'board');
    },
    // friends and duels (S22): not on Yandex or Playgama, only where the collector keeps the save's copy, not switched off
    social:
      g.platform.name === 'yandex' || !g.platform.leaderboard || hidesOurs(g.platform.leaderboard) || !isOn('social')
        ? undefined
        : () => social((m) => m.openSocial(g)),
    live: (which) => liveChunk((m) => m.liveOpen(g, which)),
    claimLogin: (at) => {
      const n = claimLogin(g.save, today);
      if (n === 0) return;
      // claimed, the login closes by itself
      g.analytics.track('dialog', { id: 'login', action: 'claim', run: g.save.runs });
      claimed(g, 'login', n, null, at);
    },
    claimWelcome: (at) => claimWelcomeGift(g, today, at),
    claimTask: (i, at) => {
      const id = g.save.daily.tasks[i]?.id;
      const n = claimTask(g.save, i);
      if (n > 0) {
        g.analytics.track('dialog', { id: 'tasks', action: 'claim', item: id ?? null, run: g.save.runs });
        claimed(g, `task_${id}`, n, panel, at);
      }
    },
    claimBonus: (at) => {
      const n = claimBonus(g.save);
      if (n > 0) claimed(g, 'task_all', n, panel, at);
    },
    claimTier: (id, at) => {
      const n = id === null ? claimAllTiers(g.save) : claimTier(g.save, id);
      if (n > 0) claimed(g, `ach_${id ?? 'all'}`, n, panel, at);
    },
    stage: (d) => {
      const to = stepStage(g.save, g.save.stage, d);
      if (to === null) return;
      g.save.stage = to;
      g.store();
      home(g);
    },
    pickStage: (stage) => {
      if (!stageOpen(g.save, stage)) return;
      g.save.stage = stage;
      g.store();
      home(g);
    },
    hardMode: (on) => {
      if (!setHardMode(g.save, on)) return false;
      g.store();
      home(g);
      return true;
    },
    claimChapter: (ch, at) => {
      const n = openChapterChest(g.save, ch);
      if (n > 0) claimed(g, `chapter_${ch}`, n, panel, at);
    },
    claimStarChest: (ch, at) => {
      const n = openStarChests(g.save, ch);
      if (n > 0) claimed(g, `starChest_${ch}`, n, panel, at);
    },
    hero: (kind) => {
      // the first battles' pace holds buys back on the home only (sim/buyPace.ts)
      const ok = !paceHeld(g.save) && buyHero(g.save, kind);
      if (ok && hint) hintDone(g, true);
      buy(g, ok, `hero_${kind}`, g.save.heroes[kind]);
    },
    talent: (kind, tier, pick) => {
      if (!setTalent(g.save.alchemy.talents, kind, g.save.heroes[kind], tier, pick)) return;
      g.store();
      g.analytics.track('talent', { kind, tier, pick, run: g.save.runs });
      home(g, `talents_${kind}`);
    },
    // the runes' rules, words and show load with the first tap or drop, out of the main chunk
    rune: (kind, op, at) => runeFlow.use((f) => (op && at ? f.runeTap(g, kind, op, at) : f.openRunes(g, kind))),
    lineup: (kind) => lineup(g, kind),
    workshop: (id) => buy(g, !paceHeld(g.save) && buyWorkshop(g.save, id), `shop_${id}`, g.save.workshop[id]),
    claimChest: (at) => {
      const n = claimChest(g.save, today);
      if (n > 0) claimed(g, 'shop_chest', n, panel, at);
    },
    watchAd: () => void shopAd(g),
    unlock: (kind) => buy(g, buyUnlock(g.save, kind), `unlock_${kind}`),
    challenge: () => playChallenge(g, false),
    challengeAd: () => void challengeAd(g),
    endless: () => playEndless(g),
    rebrew: () => doRebrew(g),
    perk: (id) => doPerk(g, id),
    claimWeek: (id, at) => doClaimWeek(g, id, at),
    rack: (at) => {
      const n = claimRack(g.save, g.now().getTime());
      if (n > 0) claimed(g, 'rack', n, panel, at);
    },
    // the sweep's rules and flow load with its first tap, out of the main chunk
    sweep: (at) => sweepFlow.use((f) => f.sweepTap(g, at)),
    fillCards: (kind) => chests.use((f) => f.fillCards(g, kind)),
    adChest: () => chests.use((f) => f.adChest(g)),
    sound: (which) => {
      flipSwitch(g.save, which);
      g.audio.prefs(g.save.sound);
      applyAccess(g.save.sound, g.app.stage);
      g.store();
      // the settings or the play and access panel, whichever the switch was on
      home(g, g.homeUi.panel === 'comfort' ? 'comfort' : 'settings');
    },
    volume: (which, v, done) => moveVolume(g, which, v, done, () => home(g, 'settings')),
    language: (l) => void language(g, l),
    buyAdFree: () => void buyAdFree(g),
    restoreAdFree: () => void restoreAdFree(g),
    buyItem: (id) => shopChunk((m) => m.buyItem(g, id)),
    restoreItems: () => shopChunk((m) => m.restore(g)),
    adPrivacy: () => g.platform.adPrivacy?.open(),
    privacyPolicy: () => g.platform.openUrl?.(t('sound.policyPage')),
    legalPage: (page) => g.platform.openUrl?.(legalUrl(page)),
    shareData: (on) => {
      const asked = panel === 'privacy';
      g.privacy.set(on);
      g.analytics.setSharing(g.privacy.sharing());
      // sent only if they said yes: the answer itself goes nowhere otherwise
      g.analytics.track('privacy', { on, from: asked ? 'ask' : 'settings', run: g.save.runs });
      home(g, asked ? null : 'settings');
    },
    remind: (on) => remindAnswer(g, on, panel === 'remind'),
    copyId: () => {
      const id = g.analytics.playerId;
      if (!id || !g.platform.copyText) return;
      void g.platform.copyText(id).then((ok) => {
        g.homeUi.idNote = ok ? 'copied' : 'failed';
        if (g.flow.is('panel') && g.homeUi.panel === 'settings') home(g, 'settings');
      });
    },
    play: () => {
      if (g.homeUi.hintOnButton) hintDone(g, false);
      g.analytics.track('battle_start_tap', { stage: g.save.stage, from: 'home', run: g.save.runs + 1 });
      g.newBattle('again');
      beginTutorial(g);
      g.platform.gameplayStart();
    },
  }, aim)), g.homeUi.tab, panel, today, fit, g.homeUi.picked, !g.autoplay && g.platform.rewardedAvailable(), hint,
  { ...extras(g), guiding: !!aim?.target, dock: room, lineRoom: line }));
  let root = build(dock, lineSpace);
  const skip = () => {
    guideSkip(g, aim?.step);
    home(g, g.homeUi.panel);
  };
  if (!drawGuide(g, root, aim, skip, dock) && (dock || lineSpace)) {
    // nothing on the page to point at: the room kept for the line goes back to the page
    root.destroy({ children: true });
    root = build(0, 0);
  }
  g.homeUi.hintHand = g.menu.getChildByLabel('hintHand', true);
  // past the guide, a hand once the player sits still (homeIdle.ts)
  idleHome(g, root, !!aim?.target || !!hint);
}

/** The card chests' flow, fetched once (core/lazyChunk.ts: a failed fetch waits seconds before the next). */
const chests = lazyChunk(() => import('./chestFlow'));

/** The runes' flow (S19), fetched once. */
const runeFlow = lazyChunk(() => import('./runeFlow'));

/** The sweep's flow, fetched with its first tap. */
const sweepFlow = lazyChunk(() => import('./sweepFlow'));

/** A flow is on its way: the runes' for the drops waiting, else the chests' for the chests waiting. */
let opening = false;

/** A home frame `dt` seconds on: the idle hand (homeIdle.ts), and the card chests waiting opened
 *  as soon as no other show plays: those a battle queued, coming home (after a new potion's
 *  reveal), and those a claim on the page queued (a daily, task, star or chapter chest, a sweep),
 *  after its crystals. Their code is out of the main chunk (chestFlow.ts); so is the runes' (runeFlow.ts),
 *  whose drops show first. A fetch that failed is not tried again before its wait is over (seconds,
 *  growing), so a chunk that does not load is not asked for every frame. */
export function homeFrame(g: Game, dt: number): void {
  idleFrame(g, dt);
  // the event's time on its pill, put right once a minute
  if (g.homeUi.live?.pill && g.flow.home && (g.homeUi.liveAt += dt) >= 60) {
    g.homeUi.liveAt = 0;
    liveQuiet((m) => m.liveTick(g));
  }
  const runes = g.save.runes.pending.length > 0;
  if (opening || g.reward.playing || g.pause.open || !g.flow.home || (!runes && g.save.cards.pending.length === 0)) return;
  opening = true;
  void (runes ? runeFlow.load().then((f) => f.rollWaiting(g)) : chests.load().then((f) => f.openWaiting(g)))
    .catch(() => {})
    .finally(() => (opening = false));
}

/** The ad-free card and the ad privacy options, where the host has them (iOS), the link to
 *  our privacy policy (everywhere but CrazyGames), and the play statistics switch with the
 *  player ID. */
export function extras(g: Pick<Game, 'platform' | 'homeUi' | 'autoplay' | 'analytics' | 'privacy' | 'save' | 'now'>): HomeExtras {
  const store = g.platform.store;
  if (g.homeUi.panel !== 'settings') g.homeUi.idNote = null;
  return {
    adFree: store ? { price: store.price(), owned: store.owned(), note: g.homeUi.storeNote } : undefined,
    adsHosted: !g.autoplay && (g.platform.rewardedHosted?.() ?? g.platform.rewardedAvailable()),
    privacy: g.platform.adPrivacy?.offered() ?? false,
    policy: !!g.platform.openUrl,
    vibrate: !!g.platform.vibrate,
    keys: g.platform.keyboard ?? pointerKind() === 'desktop',
    // no switch where nothing would be sent anyway (privacy.ts `unsent`)
    data: g.privacy.unsent ? undefined : { sending: g.analytics.sending, id: g.analytics.playerId, copy: !!g.platform.copyText, note: g.homeUi.idNote },
    remind: reminderBook(g)?.state(),
    board: boardView(g),
    live: g.homeUi.live ?? undefined,
    shop: g.homeUi.shop,
    rack: rackOpen(g.save) ? { fill: rackFill(g.save, g.now().getTime()), full: rackFull(g.save, g.now().getTime()) } : undefined,
  };
}
