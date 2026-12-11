// The game shell: owns the Pixi app, fits the 1080x1920 design to the screen and runs the
// flow battle (with skill picks) -> end -> home (upgrades) -> battle. A new player lands in a
// live first battle as soon as loading is over, no tap first; the home screen comes after it.
// The flows the Game runs live in src/game/: the tutorial (tutorialFlow.ts), a battle's end
// (ending.ts) and its result screen (resultScreen.ts), the home screen (homeScreen.ts) and its
// taps (homeActions.ts), the challenge and endless modes (modes.ts). The page starts it in boot.ts.

import { type Application, Container, TexturePool } from 'pixi.js';
import type { Analytics } from './analytics/analytics';
import { Heartbeat } from './analytics/heartbeat';
import { memProbe } from './analytics/memProbe';
import type { PrivacyChoice } from './analytics/privacy';
import { PerfReport } from './analytics/perfReport';
import { RunTracker } from './analytics/runTracker';
import { GameAudio } from './audio/engine';
import { AdPacing } from './platform/adPacing';
import type { Platform } from './platform/types';
import type { RemoteBoot } from './remote/remoteBoot';
import { Battle } from './sim/battle';
import { autoMerge } from './sim/autoMerge';
import { canHurry } from './sim/battleSpeed';
import { challengeSetup, type Challenge } from './sim/challenge';
import { towerSetup } from './sim/weekTower';
import { gameDay, rollDay } from './sim/daily';
import { chapterOf } from './sim/chapters';
import { firstSeed, parseMeta, type MetaSave } from './sim/meta';
import { stageSetup } from './sim/stars';
import { botAct } from './sim/bot';
import type { BattleEvent } from './sim/types';
import { applyAccess, restyle } from './view/access';
import { BattleView } from './view/BattleView';
import { Hud, VETERAN_MERGES } from './view/Hud';
import type { HomePanel } from './view/Home';
import { uiSound } from './view/kit';
import { Overlay } from './view/Overlay';
import { RewardLayer } from './view/reward/layer';
import { rewardFrame, rewardSound } from './game/rewardFlow';
import { loadArmyAll, waitsForArmy } from './game/armyLoad';
import { TutorialLayer } from './view/Tutorial';
import { topPick } from './view/nudges';
import { fitMenu } from './view/viewport';
import { wideMode, type WideMode } from './view/wideLayout';
import { BoardPlacer } from './game/battleLayout';
import { shakeOn } from './view/media';
import { countDaily } from './game/countDaily';
import { chapterIntro } from './game/storyBeats';
import { sceneTrack } from './game/musicScene';
import { announceReactions } from './game/reactionNews';
import { finish } from './game/ending';
import { faultHandler } from './game/faultRecover';
import { Haptics } from './game/haptics';
import { home, homeFrame } from './game/homeScreen';
import { HomeUi } from './game/homeUi';
import { RunSession, type RunCause } from './game/runSession';
import { SideWall } from './game/sideWall';
import { SAVE_KEY } from './core/keys';
import { openPause, pauseFrame, PauseLayer } from './game/pause';
import { ScreenFlow } from './game/screen';
import { showCatalysts, showSkills } from './game/skillOffer';
import type { TabLock } from './game/tabLock';
import { beginTutorial, endTutorial, lesson, pace } from './game/tutorialFlow';
import { BannerStage } from './view/battleView/bannerStage';
import { Wipe } from './view/overlay/wipe';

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
  /** The screen the game is on (game/screen.ts): the layers' visibility follows it. */
  readonly flow = new ScreenFlow(() => this.shown());
  /** The pause panel and the upright cover, over everything (game/pause.ts). */
  readonly pause = new PauseLayer(() => this.flow.is('paused'));
  private readonly haptics: Haptics;
  /** The first battle's tutorial, over everything in the battle. */
  readonly lessons = new TutorialLayer(() => endTutorial(this, true));
  /** The workshop wall beside the board when the screen is wider than it. */
  private readonly sides = new SideWall();
  private readonly board = new BoardPlacer();
  /** The home screen, laid out on the whole screen rather than the battle's board. */
  readonly menu = new Container();
  /** The reward shows over the menu: a chest, crystals, a new potion (view/reward/). */
  readonly reward = new RewardLayer();
  readonly homeUi = new HomeUi();
  readonly session = new RunSession();
  readonly save: MetaSave;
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
  /** The launch's remote table and server clock (remote/remoteBoot.ts), set at boot; the live chunk reads its events. */
  remote: RemoteBoot | null = null;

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
    // Playgama hears no synthesized sound until the files' chunk says it may (audioFiles.ts synthOn)
    this.audio.useSynth(platform.name !== 'playgama');
    this.audio.prefs(this.save.sound);
    applyAccess(this.save.sound);
    platform.onHostMute((muted) => this.audio.host(muted));
    platform.onHostPause?.(() => openPause(this));
    // a tap lands the crystals still flying from the last claim
    uiSound.tap = () => {
      this.reward.land();
      this.audio.play('tap');
    };
    this.reward.sound = this.overlay.sound = (cue) => rewardSound(this, cue);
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
    app.stage.addChild(this.sides.wall, this.sides.side, this.root, this.overlay, this.lessons, this.menu, this.reward, this.wipe, this.pause);
    // the battle view and the overlay drew their words before the save's large text was read
    restyle(app.stage);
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

  /** `cause` null: an idle battle under the home screen, no run. `week`: a duel's week (its rule). */
  newBattle(cause: RunCause | null, ch: Challenge | null = null, given: Battle | null = null, week: string | null = null): void {
    const s = this.session;
    // a friend duel given up, or broken off by any new battle (home's idle one too), is answered as it stood
    if (s.battle) s.own?.left(s.battle);
    s.tracker?.close('again');
    // a new player's runs on stage 1 share one seed until the first win, for comparable telemetry
    const fixed = cause === 'first' || cause === 'again' ? firstSeed(this.save) : null;
    const seed = fixed ?? (Math.random() * 2 ** 32) >>> 0;
    // `given`: a duel's battle, set up on the challenger's seed, week and remote overrides (social/duelPlay.ts)
    const tower = cause === 'endless' || cause === 'duel';
    const setup = ch ? challengeSetup(this.save, ch) : tower ? towerSetup(this.save, this.today()) : stageSetup(this.save);
    // the army's chunk is in by now but on the slowest of loads (armyLoad.ts): the battle waits for it
    // (a duel waits before its battle is set up: social/open.ts)
    if (!given && waitsForArmy(setup)) return void loadArmyAll().then(() => this.newBattle(cause, ch), () => {});
    const b = given ?? new Battle(ch ? ch.seed : seed, setup);
    const endless = tower ? { result: null, week: week ?? this.save.alchemy.week.id } : null;
    s.begin(b, cause ? new RunTracker(this.analytics, b, this.save.runs + 1, cause) : null, endless);
    // `ready` runs from here (past any break ad) for the runs a tap started; a run also frees the
    // textures the menu's or result screen's texts gave back to Pixi's TexturePool, which keeps them
    // on the GPU for good, after the caller has torn that screen down (docs/perf.md)
    if (s.tracker) {
      this.perf.start(ch || tower ? 0 : chapterOf(b.setup.stage), cause === 'first' || cause === 'autoplay' ? null : performance.now());
      queueMicrotask(() => TexturePool.clear());
    }
    if (cause) this.flow.go('battle');
    // the merge hint, until the player has merged once
    this.hud.hint = this.save.achievements.stats.merges === 0;
    this.hud.nudge = true;
    this.hud.veteran = this.save.achievements.stats.merges >= VETERAN_MERGES;
    this.hud.offerSpeed(!!s.tracker && canHurry(this.save), !this.autoplay && topPick(this.save));
    this.view.attach(b);
    this.view.starMark = () => !ch && !tower && cause !== 'event' && !s.revived;
    this.hud.attach(b);
    this.banners.clear();
    // today's tasks exist before the first battle counts toward them (a fresh save has none)
    rollDay(this.save, this.today());
    chapterIntro(this, cause, b);
  }

  /** A battle frame worth measuring: a run on screen and moving, no menu, overlay or skill pick up, the tab visible. */
  private measured(): boolean {
    return !this.calm() && pace(this, this.battle!) === 1;
  }

  /** Nothing moving on screen: the frame loop drops to its calm rate. A tutorial step's slow
   *  motion still moves (the crowd creeps, the hand bobs): at 30 fps it read as a stutter. */
  calm(): boolean {
    const b = this.battle;
    return !(this.flow.is('battle') && this.session.tracker && b && !b.paused && document.visibilityState === 'visible');
  }

  /** For `session_end`: `home:` and the open panel, else the tab, on the home screen; else `place`. */
  screen = (): string => (this.flow.home ? `home:${this.homeUi.panel ?? this.homeUi.tab}` : this.place().place);
  /** Where the player is, for an `anomaly`; anything but `run` is drawn at full density. */
  place(): { place: string; wave?: number } {
    if (this.flow.home) return { place: 'home' };
    if (!this.session.tracker || !this.battle) return { place: 'title' };
    return { place: this.flow.is('result') ? 'results' : 'run', wave: this.battle.wave };
  }

  private tick(dt: number): void {
    const m = fitMenu(this.app.screen.width, this.app.screen.height);
    const fit = this.board.place(this);
    this.overlay.scale.set(m.scale);
    this.overlay.layout(m.w, m.h);
    rewardFrame(this, m, dt);
    pauseFrame(this, dt, m);
    const atHome = this.flow.home;
    this.sides.update(this.battle, fit.x, m, this.root.visible, atHome, dt);
    // the workshop tune on the menus and the title, then battle, boss, victory or defeat (musicScene.ts)
    this.audio.music(sceneTrack({ home: atHome || !this.session.tracker, battle: this.battle, ended: this.session.ended, runs: this.save.runs }));
    this.wipe.update(dt, atHome, this.app.screen.width, this.app.screen.height);

    if (atHome) {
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
    if (b && this.flow.is('battle')) {
      // the bot picks its cards at once, so autoplay never stops for an offer
      if (this.autoplay && (b.choices || b.catalystChoices)) botAct(b);
      // a tutorial step slows the battle (the same ticks, fewer a second) or, short of the wall,
      // stops it up front: no time added, so the drawn board stands still too
      // and the view holds it a moment on a big hit or slows it after a boss falls (view.warp)
      const p = b.paused ? 0 : pace(this, b) * this.view.warp;
      if (p > 0) {
        const steps = this.session.loop.advance(dt * 1000, this.speed * p * this.hud.speed);
        for (let i = 0; i < steps; i++) {
          if (this.autoplay) botAct(b);
          else autoMerge(this.save, b, this.view.dragFrom !== null);
          if (b.paused || pace(this, b) < p) break;
          b.step();
        }
      }
      events = b.drain();
      this.session.own?.step?.(b, events);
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
    if (this.flow.home) home(this, this.homeUi.panel);
  }

  /** The rest of the art is in (view/art.ts): the screens that show it as pictures rather than
   *  frame by frame, the home and the panel over the battle (the skill cards), are built again. */
  artIn(): void {
    this.refresh();
    this.overlay.rebuild();
  }

  /** The layers as the screen now stands: the menu on the home screen, the battle under
   *  everything else. Leaving home tears the menu down (its texts' textures go back to Pixi). */
  private shown(): void {
    const home = this.flow.home;
    if (home === this.menu.visible) return;
    this.root.visible = !home;
    this.menu.visible = home;
    if (!home) this.menu.removeChildren().forEach((c) => c.destroy({ children: true }));
  }

  /** Ads silence the game while they play; one on screen starts the interstitials' clock over. */
  mute(on: boolean): void {
    if (on) this.pacing.shown();
    this.audio.ad(on);
  }
}
