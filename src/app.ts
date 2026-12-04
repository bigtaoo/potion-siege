// The game shell: owns the Pixi app, fits the 1080x1920 design to the screen and runs the
// flow battle (with skill picks) -> end -> home (upgrades) -> battle. A new player lands in a
// live first battle as soon as loading is over, no tap first; the home screen comes after it.
// The flows the Game runs live in src/game/: the tutorial (tutorialFlow.ts), a battle's end
// (ending.ts) and its result screen (resultScreen.ts), the home screen (homeScreen.ts) and its
// taps (homeActions.ts), the challenge and endless modes (modes.ts); boot()'s helpers in
// startup.ts.

// first, so errors thrown while the rest loads are caught (reported once the anomalies listen)
import { takeEarlyErrors } from './analytics/earlyErrors';
import { Application, Container, TexturePool } from 'pixi.js';
import type { Analytics } from './analytics/analytics';
import { Heartbeat, watchPage } from './analytics/heartbeat';
import { memProbe } from './analytics/memProbe';
import { deviceTimeZone, PrivacyChoice, privacyRegion } from './analytics/privacy';
import { PerfReport } from './analytics/perfReport';
import { RunTracker } from './analytics/runTracker';
import { GameAudio } from './audio/engine';
import { detectLocale, loadLocale, setLocale } from './i18n';
import { AdPacing } from './platform/adPacing';
import type { Platform } from './platform/types';
import { Battle } from './sim/battle';
import { canHurry, FAST } from './game/battleSpeed';
import { challengeSetup, type Challenge, type ChallengeResult } from './sim/challenge';
import { type EndlessResult } from './sim/endless';
import { towerSetup } from './sim/weekTower';
import { gameDay, rollDay } from './sim/daily';
import { chapterOf } from './sim/chapters';
import { firstSeed, parseMeta, Purse, type MetaSave } from './sim/meta';
import { stageSetup, type StarsResult } from './sim/stars';
import { botAct } from './sim/bot';
import { Tutorial, type TutorialStep } from './sim/tutorial';
import type { BattleEvent, HeroKind } from './sim/types';
import { loadArt, restOfArt } from './view/art';
import { BattleView } from './view/BattleView';
import { Hud, VETERAN_MERGES } from './view/Hud';
import { loadHome, whenHomeLate, type HomePanel, type HomeTab } from './view/Home';
import type { FeedbackAsk } from './view/feedback';
import { uiSound } from './view/kit';
import { Overlay } from './view/Overlay';
import { TutorialLayer } from './view/Tutorial';
import { COLORS } from './view/ui';
import { SideInfo } from './view/SideInfo';
import { sideBackdrop } from './view/sideLook';
import { FixedStep } from './view/fixedStep';
import { patchGraphicsDestroy } from './view/graphicsDestroy';
import { topPick } from './view/nudges';
import { densityCap, levelRange, QUALITY_MODES, type QualityMode } from './view/quality';
import { QualityRuntime } from './view/qualityRuntime';
import { fitMenu, type MenuFit } from './view/viewport';
import { wideMode, type WideMode } from './view/wideLayout';
import { placeBattle } from './game/battleLayout';
import { tapToSummon } from './game/tutorialTap';
import { shakeOn } from './view/media';
import { countDaily } from './game/countDaily';
import { announceReactions } from './game/reactionNews';
import { finish } from './game/ending';
import { faultHandler } from './game/faultRecover';
import { gameHandle, type GameHandle } from './game/handle';
import { Haptics } from './game/haptics';
import { home, homeFrame } from './game/homeScreen';
import { LANG_KEY, SAVE_KEY } from './game/keys';
import { openPause, pauseFrame, PauseLayer } from './game/pause';
import { urlSwitches } from './game/switches';
import { showCatalysts, showSkills } from './game/skillOffer';
import { createAnalytics, device, loadedBeacon, showLocale, trackSessionStart } from './game/startup';
import { pageLink, staleNotice, TabLock } from './game/tabLock';
import { beginTutorial, endTutorial, lesson, pace } from './game/tutorialFlow';
import { readFxTier } from './view/battleView/impactTier';
import { BannerStage } from './view/battleView/bannerStage';
import { Wipe } from './view/overlay/wipe';

export async function boot(platform: Platform): Promise<GameHandle> {
  // the URL switches; a release build reads only ?lang (game/switches.ts)
  const params = urlSwitches(location.search);
  // ?lang= (testing) over the player's pick over the device's language; a table that cannot be
  // fetched (offline) leaves English
  const want = detectLocale([params.get('lang'), platform.storage.getItem(LANG_KEY), ...platform.languages()]);
  // the language's table and the first battle's art come in while the renderer starts
  const table = loadLocale(want);
  const art = loadArt();
  // a returning player's game opens on the home screen, whose code is a chunk of its own
  const homeCode = platform.storage.getItem(SAVE_KEY) ? loadHome().catch(() => false) : null;

  patchGraphicsDestroy();
  const app = new Application();
  // a 3x phone's own pixels for the screens around a battle, which draws at its level's (view/quality.ts);
  // the iOS app stays at 2, as standing's after its 3x build never booted on an iPhone 15
  const resolution = Math.min(window.devicePixelRatio || 1, densityCap(platform.name));
  await app.init({
    background: COLORS.bg,
    resizeTo: platform.mount ?? window,
    resolution,
    autoDensity: true,
    // at 2x and up the pixels are small enough that edges look smooth without it, and MSAA at 3x
    // is a big part of a phone GPU's frame
    antialias: resolution < 2,
    preference: 'webgl',
  });
  (platform.mount ?? document.body).appendChild(app.canvas);
  await table;
  const lang = showLocale(setLocale(want));
  await art;
  app.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // players in the EEA, the UK and Switzerland are asked before play statistics go out
  const privacy = new PrivacyChoice(platform.storage, privacyRegion(platform.country?.() ?? null, deviceTimeZone()));
  const analytics = createAnalytics(platform, params, privacy);
  const game = new Game(app, platform, params, analytics, privacy);
  tapToSummon(game);
  // our own frame loop from here on: a frame rate and resolution the device keeps up with
  const mode = params.get('quality') as QualityMode;
  const quality = new QualityRuntime(app, levelRange(QUALITY_MODES.includes(mode) ? mode : 'auto', device(app)), () => game.calm(), () => game.place().place !== 'run', densityCap(platform.name));
  quality.onFault = game.fault;
  game.view.scenery = () => quality.governor.level;
  readFxTier(() => quality.settings.name);
  if (import.meta.env.DEV) Object.assign(window, { __game: game });
  platform.loaded();
  trackSessionStart(analytics, platform, app, lang);
  game.perf.anomalies.listen(window, app.canvas);
  for (const e of takeEarlyErrors()) game.perf.anomalies.report(e.kind, { ...e.props, place: 'boot' });
  // the first tap or key ever: the player is really there (the battle is already live by then)
  const input = () => {
    analytics.first('first_input', { t: analytics.sessionSeconds });
    for (const type of ['pointerdown', 'keydown']) window.removeEventListener(type, input, true);
  };
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, input, { capture: true, passive: true });
  // mobile browsers often skip pagehide, so also flush whenever the tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      game.perf.hidden();
      game.run?.hidden();
      analytics.flush();
    }
  });
  // time on screen, an `alive` beat each minute of it, and one leave per time away (bfcache)
  watchPage(game.beat, () => game.leave(), () => game.back());
  await homeCode;
  game.start();
  // one tab plays: an older one stops, keeps its save off the newer one's, and says why
  game.tabs = new TabLock(pageLink(), () => ((quality.stopped = true), game.audio.host(true), staleNotice(document.body)));
  // the first battle frame is on screen two animation frames later: the `loaded` checkpoint, and
  // the mark scripts/firstFrame.mjs times. Only then the art the first frame did not wait for,
  // so it does not share the line with the boot: screens built without it are built again.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      performance.mark('first_frame');
      loadedBeacon(platform, analytics);
      void restOfArt().then(() => game.artIn());
      whenHomeLate(() => game.refresh());
      void loadHome().then((late) => late && game.refresh(), () => {});
    }),
  );
  return gameHandle(game, platform.updates);
}

/** Exported for the modules in src/game/ that run its flows, and for the ad-flow tests, which
 *  drive it over a stand-in Pixi app. */
export class Game {
  // The game's own, open to the flows in src/game/ (and the tests), not to be touched from
  // anywhere else.
  readonly root = new Container();
  readonly view = new BattleView();
  readonly hud: Hud;
  /** On the whole screen like the menus, over the battle. */
  readonly overlay = new Overlay();
  /** The boss bar and the wave plates, in the screen's frame between the field and the Hud. */
  readonly banners = new BannerStage();
  /** The doors that slide open on the cut between the home screen and the battle. */
  private readonly wipe = new Wipe();
  /** The pause panel and the upright cover, over everything (game/pause.ts). */
  readonly pause = new PauseLayer();
  private readonly haptics: Haptics;
  /** The first battle's tutorial, over everything in the battle. */
  readonly lessons = new TutorialLayer(() => endTutorial(this, true));
  tutorial: Tutorial | null = null;
  /** The workshop wall beside the board when the screen is wider than it. */
  private readonly wall = new Container();
  /** On the wall: the skills and damage on the left, the coming waves on the right. */
  private readonly side = new SideInfo();
  private wallSize = '';
  /** The home screen, laid out on the whole screen rather than the battle's board. */
  readonly menu = new Container();
  menuFit: MenuFit | null = null;
  tab: HomeTab = 'battle';
  panel: HomePanel = null;
  /** How the last buy or restore of the ad-free card went, on its strip until the tab changes. */
  storeNote: string | null = null;
  battle: Battle | null = null;
  run: RunTracker | null = null;
  save: MetaSave;
  /** Set at boot: once a newer tab has taken over, this one keeps its save off the storage. */
  tabs: TabLock | null = null;
  /** Crystals paid for the current battle: what it earned and the ×2. */
  purse = new Purse();
  /** A reserve potion tapped on the lineup row, waiting for the one it replaces. */
  picked: HeroKind | null = null;
  /** The battle is today's challenge: which one, the streak bonus its start paid and, once it
   *  ended, what it booked. */
  challenge: { ch: Challenge; streakBonus: number; result: ChallengeResult | null } | null = null;
  /** The tower run on, and the week whose rule it climbs under. */
  endless: { result: EndlessResult | null; week: string } | null = null;
  revived = false;
  /** The stars a won stage booked, for the result screen. */
  stars: StarsResult | null = null;
  /** The battle's end is booked: the battle stands still and is not booked again while the
   *  result screen waits on an ad (it is hidden then) until a revive brings it back. */
  ended = false;
  /** The result screen's ad offers already reported, so a screen shown again does not count
   *  twice; a revive on offer also keeps the midgame ad out of the break (resultScreen.breakAd). */
  offered = { revive: false, double: false };
  /** A rewarded ad was watched since the battle ended (the ×2): the portal wants no midgame ad
   *  chained after it in the same break. */
  rewardedSinceEnd = false;
  /** Battle play since the last ad, which paces the interstitials (platform/adPacing.ts). */
  readonly pacing = new AdPacing();
  /** The day the login panel last opened by itself. */
  loginShown = '';
  /** The consent panel opened by itself this session (once is enough; the settings have the switch). */
  consentShown = false;
  /** The consent panel opened on this visit home: the login waits for the next visit, so a new
   *  player never closes two panels before a battle. */
  consentVisit = false;
  /** How the last copy of the player ID went, shown on its button until the settings close. */
  idNote: 'copied' | 'failed' | null = null;
  /** The tutorial step on screen for `tutorial_step`: when it first showed (battle seconds, and
   *  session seconds for how long the player looked at it while the battle crept on). */
  tutLog: { step: TutorialStep; shownT: number | null; shownS: number | null } | null = null;
  /** When this battle's result screen first came up (ms), for `result_action`; 0 before. */
  resultAt = 0;
  /** The one-time rating question on the result screen after run 3 (web only), while it is up. */
  ask: FeedbackAsk | null = null;
  /** The home screen's one-time pointer is on the potion's button (so leaving the tab ends it). */
  hintOnButton = false;
  hintHand: Container | null = null;
  readonly autoplay: boolean;
  private readonly speed: number;
  /** Whether a wide screen turns the battle field on its side (?wide=off keeps it upright; view/wideLayout.ts). */
  readonly wide: WideMode;
  /** Turns frame time into battle ticks, `speed` times over, and says how far into the next tick the view is. */
  private loop = new FixedStep();
  readonly audio = new GameAudio();
  /** The `perf` and `anomaly` telemetry: battle frames only, see analytics/perfReport. */
  readonly perf: PerfReport;
  /** A frame threw: reported, the battle settled, home afresh (game/faultRecover.ts). */
  readonly fault: (err: unknown) => void;
  /** Seconds on screen and the `alive` beat (analytics/heartbeat.ts). */
  readonly beat: Heartbeat;

  constructor(
    readonly app: Application,
    readonly platform: Platform,
    params: URLSearchParams,
    readonly analytics: Analytics,
    readonly privacy: PrivacyChoice,
  ) {
    this.save = parseMeta(platform.storage.getItem(SAVE_KEY));
    this.autoplay = params.has('autoplay');
    this.wide = wideMode(params.get('wide'));
    this.speed = Math.max(1, Number(params.get('speed')) || 1);
    this.perf = new PerfReport(analytics, memProbe(app), () => this.place(), this.speed);
    this.fault = faultHandler(this);
    this.beat = new Heartbeat(analytics, () => ({ ...this.place(), ...(this.run && this.battle ? { stage: this.battle.setup.stage } : {}) }), undefined, document.visibilityState !== 'hidden');
    this.audio.attach();
    this.audio.prefs(this.save.sound);
    platform.onHostMute((muted) => this.audio.host(muted));
    platform.onHostPause?.(() => openPause(this));
    uiSound.tap = () => this.audio.play('tap');
    this.hud = new Hud(
      () => this.battle?.summon(),
      () => this.battle?.upgrade(),
      () => openPause(this),
    );
    this.haptics = new Haptics(platform.vibrate, () => this.save.sound.haptics);
    // the A line's calm setting stills the shake too (off while the save has none)
    this.view.shakes = () => shakeOn(this.save.sound.shake) && !(this.save.sound as { calm?: boolean }).calm;
    this.view.kills.landed = () => this.hud.coinLanded();
    // the coins fly to the HUD's coin wherever it stands, the field turned or not
    this.view.kills.target = () => this.view.kills.toLocal(this.hud.toGlobal(this.hud.coinAt()));
    this.root.addChild(this.view, this.banners, this.hud);
    this.menu.visible = false;
    app.stage.addChild(this.wall, this.side, this.root, this.overlay, this.lessons, this.menu, this.wipe, this.pause);
    app.ticker.add((ticker) => {
      try {
        this.tick(Math.min(ticker.deltaMS / 1000, 0.1));
      } catch (err) {
        this.fault(err);
      }
      this.perf.tick(ticker.deltaMS, this.measured(), this.battle?.enemies.length ?? 0);
      if (this.measured()) this.pacing.played(ticker.deltaMS);
    });
  }

  start(): void {
    if (this.autoplay) {
      this.newBattle('autoplay');
      this.platform.gameplayStart();
      return;
    }
    if (this.save.runs > 0) {
      home(this);
      return;
    }
    // a new player: straight into the first battle, live, with the tutorial pointing
    this.newBattle('first');
    beginTutorial(this);
    this.platform.gameplayStart();
  }

  /** The page is going away: report the run in progress, the session length and the screen left on. */
  leave(): void {
    this.store(); // task progress made in the battle so far
    if (this.run && this.battle && !this.battle.result) this.perf.quit();
    this.run?.close('pagehide');
    this.analytics.track('session_end', { secs: this.analytics.sessionSeconds, vis: this.beat.seconds, runs: this.save.runs, best: this.save.bestWave, screen: this.screen() });
    this.analytics.flush();
  }

  /** The page came back from the back/forward cache: the run left on pagehide goes on. */
  back(): void {
    if (this.battle && !this.battle.result) this.run?.reopen();
  }

  /** `cause` null: an idle battle under the home screen, no run. */
  newBattle(cause: 'first' | 'again' | 'next' | 'autoplay' | 'challenge' | 'endless' | null, ch: Challenge | null = null): void {
    this.run?.close('again');
    // a new player's runs on stage 1 share one seed until the first win, for comparable telemetry
    const fixed = cause === 'first' || cause === 'again' ? firstSeed(this.save) : null;
    const seed = fixed ?? (Math.random() * 2 ** 32) >>> 0;
    this.battle = ch ? new Battle(ch.seed, challengeSetup(this.save, ch)) : new Battle(seed, cause === 'endless' ? towerSetup(this.save, gameDay(this.save, new Date())) : stageSetup(this.save));
    this.challenge = null;
    this.endless = cause === 'endless' ? { result: null, week: this.save.alchemy.week.id } : null;
    this.purse = new Purse();
    this.run = cause ? new RunTracker(this.analytics, this.battle, this.save.runs + 1, cause) : null;
    // `ready` runs from here (past any break ad) for the runs a tap started; a run also frees the
    // textures the menu's or result screen's texts gave back to Pixi's TexturePool, which keeps them
    // on the GPU for good, after the caller has torn that screen down (docs/perf.md)
    if (this.run) {
      this.perf.start(ch || cause === 'endless' ? 0 : chapterOf(this.battle.setup.stage), cause === 'first' || cause === 'autoplay' ? null : performance.now());
      queueMicrotask(() => TexturePool.clear());
    }
    this.revived = false;
    this.stars = null;
    this.ended = false;
    this.offered = { revive: false, double: false };
    this.resultAt = 0;
    this.tutorial = null;
    this.tutLog = null;
    // the merge hint, until the player has merged once
    this.hud.hint = this.save.achievements.stats.merges === 0;
    this.hud.nudge = true;
    this.hud.veteran = this.save.achievements.stats.merges >= VETERAN_MERGES;
    this.hud.offerSpeed(!!this.run && !ch && canHurry(this.save, this.battle.setup), !this.autoplay && topPick(this.save));
    this.loop = new FixedStep();
    this.view.attach(this.battle);
    this.view.starMark = () => !ch && cause !== 'endless' && !this.revived;
    this.hud.attach(this.battle);
    this.banners.clear();
    // today's tasks exist before the first battle counts toward them (a fresh save has none)
    rollDay(this.save, gameDay(this.save, new Date()));
  }

  /** A battle frame worth measuring: a run on screen and moving, no menu, overlay or skill pick up, the tab visible. */
  private measured(): boolean {
    return !this.calm() && pace(this, this.battle!) === 1;
  }

  /** Nothing moving on screen: the frame loop drops to its calm rate. A tutorial step's slow
   *  motion still moves (the crowd creeps, the hand bobs): at 30 fps it read as a stutter. */
  calm(): boolean {
    const b = this.battle;
    return !(this.run && b && !b.paused && !this.pause.open && !this.menu.visible && !this.overlay.visible && !this.ended && document.visibilityState === 'visible');
  }

  /** Where the player is, for an `anomaly`; anything but `run` is drawn at full density. */
  /** For `session_end`: `home:` and the open panel, else the tab, on the home screen; else `place`. */
  screen = (): string => (this.menu.visible ? `home:${this.panel ?? this.tab}` : this.place().place);
  place(): { place: string; wave?: number } {
    if (this.menu.visible) return { place: 'home' };
    if (!this.run || !this.battle) return { place: 'title' };
    return { place: this.ended ? 'results' : 'run', wave: this.battle.wave };
  }

  private tick(dt: number): void {
    const m = fitMenu(this.app.screen.width, this.app.screen.height);
    const fit = placeBattle(this);
    this.overlay.scale.set(m.scale);
    this.overlay.layout(m.w, m.h);
    pauseFrame(this, dt, m);
    this.sideWall(fit.x, m);
    this.side.update(this.battle, fit.x / m.scale, m, this.wall.visible && !this.menu.visible, dt);
    // the workshop tune on the menus and the title, the battle loop while a battle runs
    this.audio.music(this.menu.visible || !this.run ? 'workshop' : this.ended ? null : 'battle');
    this.wipe.update(dt, this.menu.visible, this.app.screen.width, this.app.screen.height);

    if (this.menu.visible) {
      this.lessons.visible = false;
      this.menu.scale.set(m.scale);
      homeFrame(this, dt);
      const old = this.menuFit;
      // a new page size is a new layout
      if (!old || old.wide !== m.wide || Math.abs(old.w - m.w) > 1 || Math.abs(old.h - m.h) > 1) home(this, this.panel);
      return;
    }

    const b = this.battle;
    let events: BattleEvent[] = [];
    if (b && !this.overlay.visible && !this.ended && !this.pause.open) {
      // the bot picks its cards at once, so autoplay never stops for an offer
      if (this.autoplay && (b.choices || b.catalystChoices)) botAct(b);
      // a tutorial step slows the battle (the same ticks, fewer a second) or, short of the wall,
      // stops it up front: no time added, so the drawn board stands still too
      // and the view holds it a moment on a big hit or slows it after a boss falls (view.warp)
      const p = b.paused ? 0 : pace(this, b) * this.view.warp;
      if (p > 0) {
        const steps = this.loop.advance(dt * 1000, this.speed * p * (this.hud.fast ? FAST : 1));
        for (let i = 0; i < steps; i++) {
          if (this.autoplay) botAct(b);
          if (b.paused || pace(this, b) < p) break;
          b.step();
        }
      }
      events = b.drain();
      this.run?.onEvents(events);
      if (this.run && !this.autoplay) {
        announceReactions(this, events);
        countDaily(this.save, events);
      }
      this.view.react(events);
      this.audio.battle(events);
      this.haptics.react(events);
      this.hud.react(events);
      this.banners.react(events);
      // an offer made on the tick's last step (or by the bot's own upgrade) would otherwise open the overlay
      if (this.autoplay && (b.choices || b.catalystChoices)) botAct(b);
      if (b.choices) showSkills(this, b);
      else if (b.catalystChoices) showCatalysts(this, b);
      else if (b.result) finish(this, b);
    }
    lesson(this, b, events, m, this.pause.open ? 0 : dt);
    this.overlay.tick(dt);
    this.view.update(dt, this.loop.alpha);
    this.hud.update(dt);
    this.banners.x = this.hud.x;
    this.banners.update(dt, this.view.boss, !b || b.paused);
  }

  /** Fills the bars beside the board with the workshop wall, the board casting a shadow on it. */
  private sideWall(boardX: number, m: MenuFit): void {
    this.wall.visible = this.root.visible && boardX > 1;
    // the scale and the board's edge too: a window resized at the same shape keeps m.w x m.h
    const size = `${Math.round(m.w)}x${Math.round(m.h)}@${m.scale.toFixed(4)}/${Math.round(boardX)}`;
    if (!this.wall.visible || size === this.wallSize) return;
    this.wallSize = size;
    this.wall.removeChildren().forEach((c) => c.destroy());
    this.wall.scale.set(m.scale);
    this.wall.addChild(sideBackdrop(m.w, m.h, boardX / m.scale));
  }

  /** Plays a rewarded ad over the overlay that is up, which takes no taps until it is over; an
   *  ad that broke counts as not watched. */
  async watch(): Promise<boolean> {
    this.overlay.interactiveChildren = false; // no second tap while the ad plays
    try {
      const ok = await this.platform.rewarded(() => this.mute(true));
      if (ok) this.rewardedSinceEnd = true;
      return ok;
    } catch {
      return false;
    } finally {
      this.overlay.interactiveChildren = true;
      this.mute(false);
    }
  }

  /** Writes the save; the bot's battles (?autoplay) play on it in memory but never keep it, nor
   *  does a tab a newer one took over (game/tabLock.ts). */
  store(): void {
    if (this.autoplay || this.tabs?.stale) return;
    this.platform.storage.setItem(SAVE_KEY, JSON.stringify(this.save));
  }

  /** The home screen again with what the host now says (a purchase, a refund, an ad loaded). */
  refresh(): void {
    if (this.menu.visible) home(this, this.panel);
  }

  /** The rest of the art is in (view/art.ts): the screens that show it as pictures rather than
   *  frame by frame, the home and the panel over the battle (the skill cards), are built again. */
  artIn(): void {
    this.refresh();
    this.overlay.rebuild();
  }

  /** Ads silence the game while they play; one on screen starts the interstitials' clock over. */
  mute(on: boolean): void {
    if (on) this.pacing.shown();
    this.audio.ad(on);
  }
}
