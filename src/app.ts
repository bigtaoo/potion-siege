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
import { challengeSetup, type Challenge } from './sim/challenge';
import { towerSetup } from './sim/weekTower';
import { gameDay, rollDay } from './sim/daily';
import { chapterOf } from './sim/chapters';
import { firstSeed, parseMeta, type MetaSave } from './sim/meta';
import { stageSetup } from './sim/stars';
import { botAct } from './sim/bot';
import { Tutorial, type TutorialStep } from './sim/tutorial';
import type { BattleEvent } from './sim/types';
import { loadArt, restOfArt } from './view/art';
import { BattleView } from './view/BattleView';
import { Hud, VETERAN_MERGES } from './view/Hud';
import { loadHome, whenHomeLate, type HomePanel } from './view/Home';
import { uiSound } from './view/kit';
import { Overlay } from './view/Overlay';
import { TutorialLayer } from './view/Tutorial';
import { COLORS } from './view/ui';
import { patchGraphicsDestroy } from './view/graphicsDestroy';
import { topPick } from './view/nudges';
import { densityCap, levelRange, QUALITY_MODES, type QualityMode } from './view/quality';
import { QualityRuntime } from './view/qualityRuntime';
import { fitMenu } from './view/viewport';
import { wideMode, type WideMode } from './view/wideLayout';
import { BoardPlacer } from './game/battleLayout';
import { tapToSummon } from './game/tutorialTap';
import { shakeOn } from './view/media';
import { countDaily } from './game/countDaily';
import { announceReactions } from './game/reactionNews';
import { finish } from './game/ending';
import { faultHandler } from './game/faultRecover';
import { gameHandle, type GameHandle } from './game/handle';
import { Haptics } from './game/haptics';
import { home, homeFrame } from './game/homeScreen';
import { HomeUi } from './game/homeUi';
import { RunSession, type RunCause } from './game/runSession';
import { SideWall } from './game/sideWall';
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
      game.session.tracker?.hidden();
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
 *  drive it over a stand-in Pixi app. The flows' state is kept in two parts the Game owns: the
 *  battle on (`session`, game/runSession.ts) and the home screen's (`homeUi`, game/homeUi.ts). */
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
  /** The tutorial of the battle on and its step on screen for `tutorial_step` (game/tutorialFlow.ts). */
  tutorial: Tutorial | null = null;
  tutLog: { step: TutorialStep; shownT: number | null; shownS: number | null } | null = null;
  /** The workshop wall beside the board when the screen is wider than it. */
  private readonly sides = new SideWall();
  private readonly board = new BoardPlacer();
  /** The home screen, laid out on the whole screen rather than the battle's board. */
  readonly menu = new Container();
  readonly homeUi = new HomeUi();
  readonly session = new RunSession();
  save: MetaSave;
  /** Set at boot: once a newer tab has taken over, this one keeps its save off the storage. */
  tabs: TabLock | null = null;
  /** Battle play since the last ad, which paces the interstitials (platform/adPacing.ts). */
  readonly pacing = new AdPacing();
  readonly autoplay: boolean;
  private readonly speed: number;
  /** Whether a wide screen turns the battle field on its side (?wide=off keeps it upright; view/wideLayout.ts). */
  readonly wide: WideMode;
  readonly audio = new GameAudio();
  /** The `perf` and `anomaly` telemetry: battle frames only, see analytics/perfReport. */
  readonly perf: PerfReport;
  /** A frame threw: reported, the battle settled, home afresh (game/faultRecover.ts). */
  readonly fault: (err: unknown) => void;
  /** Seconds on screen and the `alive` beat (analytics/heartbeat.ts). */
  readonly beat: Heartbeat;
  /** The clock the game's day is read from (today()); the tests' world can set a fixed one. */
  now: () => Date = () => new Date();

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
    this.beat = new Heartbeat(analytics, () => ({ ...this.place(), ...(this.session.tracker && this.battle ? { stage: this.battle.setup.stage } : {}) }), undefined, document.visibilityState !== 'hidden');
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
    this.view.shakes = () => shakeOn(this.save.sound.shake);
    this.view.kills.landed = () => this.hud.coinLanded();
    // the coins fly to the HUD's coin wherever it stands, the field turned or not
    this.view.kills.target = () => this.view.kills.toLocal(this.hud.toGlobal(this.hud.coinAt()));
    this.root.addChild(this.view, this.banners, this.hud);
    this.menu.visible = false;
    app.stage.addChild(this.sides.wall, this.sides.side, this.root, this.overlay, this.lessons, this.menu, this.wipe, this.pause);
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

  /** The battle on (the session's), from its start to the next one's. */
  get battle(): Battle | null {
    return this.session.battle;
  }

  /** The game's day (sim/daily.ts gameDay) by the save and the clock. */
  today(): string {
    return gameDay(this.save, this.now());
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
    if (this.session.tracker && this.battle && !this.battle.result) this.perf.quit();
    this.session.tracker?.close('pagehide');
    this.analytics.track('session_end', { secs: this.analytics.sessionSeconds, vis: this.beat.seconds, runs: this.save.runs, best: this.save.bestWave, screen: this.screen() });
    this.analytics.flush();
  }

  /** The page came back from the back/forward cache: the run left on pagehide goes on. */
  back(): void {
    if (this.battle && !this.battle.result) this.session.tracker?.reopen();
  }

  /** `cause` null: an idle battle under the home screen, no run. */
  newBattle(cause: RunCause | null, ch: Challenge | null = null): void {
    const s = this.session;
    s.tracker?.close('again');
    // a new player's runs on stage 1 share one seed until the first win, for comparable telemetry
    const fixed = cause === 'first' || cause === 'again' ? firstSeed(this.save) : null;
    const seed = fixed ?? (Math.random() * 2 ** 32) >>> 0;
    const b = ch ? new Battle(ch.seed, challengeSetup(this.save, ch)) : new Battle(seed, cause === 'endless' ? towerSetup(this.save, this.today()) : stageSetup(this.save));
    const endless = cause === 'endless' ? { result: null, week: this.save.alchemy.week.id } : null;
    s.begin(b, cause ? new RunTracker(this.analytics, b, this.save.runs + 1, cause) : null, endless);
    // `ready` runs from here (past any break ad) for the runs a tap started; a run also frees the
    // textures the menu's or result screen's texts gave back to Pixi's TexturePool, which keeps them
    // on the GPU for good, after the caller has torn that screen down (docs/perf.md)
    if (s.tracker) {
      this.perf.start(ch || cause === 'endless' ? 0 : chapterOf(b.setup.stage), cause === 'first' || cause === 'autoplay' ? null : performance.now());
      queueMicrotask(() => TexturePool.clear());
    }
    this.tutorial = null;
    this.tutLog = null;
    // the merge hint, until the player has merged once
    this.hud.hint = this.save.achievements.stats.merges === 0;
    this.hud.nudge = true;
    this.hud.veteran = this.save.achievements.stats.merges >= VETERAN_MERGES;
    this.hud.offerSpeed(!!s.tracker && !ch && canHurry(this.save, b.setup), !this.autoplay && topPick(this.save));
    this.view.attach(b);
    this.view.starMark = () => !ch && cause !== 'endless' && !s.revived;
    this.hud.attach(b);
    this.banners.clear();
    // today's tasks exist before the first battle counts toward them (a fresh save has none)
    rollDay(this.save, this.today());
  }

  /** A battle frame worth measuring: a run on screen and moving, no menu, overlay or skill pick up, the tab visible. */
  private measured(): boolean {
    return !this.calm() && pace(this, this.battle!) === 1;
  }

  /** Nothing moving on screen: the frame loop drops to its calm rate. A tutorial step's slow
   *  motion still moves (the crowd creeps, the hand bobs): at 30 fps it read as a stutter. */
  calm(): boolean {
    const b = this.battle;
    return !(this.session.tracker && b && !b.paused && !this.pause.open && !this.menu.visible && !this.overlay.visible && !this.session.ended && document.visibilityState === 'visible');
  }

  /** For `session_end`: `home:` and the open panel, else the tab, on the home screen; else `place`. */
  screen = (): string => (this.menu.visible ? `home:${this.homeUi.panel ?? this.homeUi.tab}` : this.place().place);
  /** Where the player is, for an `anomaly`; anything but `run` is drawn at full density. */
  place(): { place: string; wave?: number } {
    if (this.menu.visible) return { place: 'home' };
    if (!this.session.tracker || !this.battle) return { place: 'title' };
    return { place: this.session.ended ? 'results' : 'run', wave: this.battle.wave };
  }

  private tick(dt: number): void {
    const m = fitMenu(this.app.screen.width, this.app.screen.height);
    const fit = this.board.place(this);
    this.overlay.scale.set(m.scale);
    this.overlay.layout(m.w, m.h);
    pauseFrame(this, dt, m);
    this.sides.update(this.battle, fit.x, m, this.root.visible, this.menu.visible, dt);
    // the workshop tune on the menus and the title, the battle loop while a battle runs
    this.audio.music(this.menu.visible || !this.session.tracker ? 'workshop' : this.session.ended ? null : 'battle');
    this.wipe.update(dt, this.menu.visible, this.app.screen.width, this.app.screen.height);

    if (this.menu.visible) {
      this.lessons.visible = false;
      this.menu.scale.set(m.scale);
      homeFrame(this, dt);
      const old = this.homeUi.menuFit;
      // a new page size is a new layout
      if (!old || old.wide !== m.wide || Math.abs(old.w - m.w) > 1 || Math.abs(old.h - m.h) > 1) home(this, this.homeUi.panel);
      return;
    }

    const b = this.battle;
    let events: BattleEvent[] = [];
    if (b && !this.overlay.visible && !this.session.ended && !this.pause.open) {
      // the bot picks its cards at once, so autoplay never stops for an offer
      if (this.autoplay && (b.choices || b.catalystChoices)) botAct(b);
      // a tutorial step slows the battle (the same ticks, fewer a second) or, short of the wall,
      // stops it up front: no time added, so the drawn board stands still too
      // and the view holds it a moment on a big hit or slows it after a boss falls (view.warp)
      const p = b.paused ? 0 : pace(this, b) * this.view.warp;
      if (p > 0) {
        const steps = this.session.loop.advance(dt * 1000, this.speed * p * (this.hud.fast ? FAST : 1));
        for (let i = 0; i < steps; i++) {
          if (this.autoplay) botAct(b);
          if (b.paused || pace(this, b) < p) break;
          b.step();
        }
      }
      events = b.drain();
      this.session.tracker?.onEvents(events);
      if (this.session.tracker && !this.autoplay) {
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
    this.view.update(dt, this.session.loop.alpha);
    this.hud.update(dt);
    this.banners.x = this.hud.x;
    this.banners.update(dt, this.view.boss, !b || b.paused);
  }

  /** Plays a rewarded ad over the overlay that is up, which takes no taps until it is over; an
   *  ad that broke counts as not watched. */
  async watch(): Promise<boolean> {
    this.overlay.interactiveChildren = false; // no second tap while the ad plays
    try {
      const ok = await this.platform.rewarded(() => this.mute(true));
      if (ok) this.session.rewardedSinceEnd = true;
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

  /** The home screen (game/homeScreen.ts) with `panel` open, built anew. */
  showHome(panel: HomePanel = null): void {
    home(this, panel);
  }

  /** The home screen again with what the host now says (a purchase, a refund, an ad loaded). */
  refresh(): void {
    if (this.menu.visible) home(this, this.homeUi.panel);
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
