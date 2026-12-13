// The page's start: the URL switches, the language and the art loading while the renderer
// starts, the play statistics (startup.ts), the Game itself (app.ts), its frame loop's quality
// runtime and the page's listeners, then the first battle or the home screen.

// first, so errors thrown while the rest loads are caught (reported once the anomalies listen)
import { takeEarlyErrors } from './analytics/earlyErrors';
import { Application } from 'pixi.js';
import { watchPage } from './analytics/heartbeat';
import { Game } from './app';
import { gameHandle, type GameHandle } from './game/handle';
import { LANG_KEY, SAVE_KEY } from './core/keys';
import { createAnalytics, device, loadedBeacon, privacyFor, showLocale, trackSessionStart } from './game/startup';
import { urlSwitches } from './core/switches';
import { pageLink, staleNotice, TabLock } from './game/tabLock';
import { listenKeys } from './game/keys';
import { tapToSummon } from './game/tutorialTap';
import { detectLocale, loadLocale, setLocale } from './i18n';
import type { Platform } from './platform/types';
import { applyAtBoot, startRemote } from './remote/remoteStart';
import { loadArt, restOfArt } from './view/art';
import { readFxTier } from './view/battleView/impactTier';
import { patchGraphicsDestroy } from './view/graphicsDestroy';
import { loadHome, whenHomeLate } from './view/Home';
import { loadArmyAll } from './game/armyLoad';
import { webAdFree } from './game/adFree';
import { shopQuiet } from './shop/lazy';
import { prefetchChunks } from './game/prefetch';
import { owns } from './sim/iapSave';
import { densityCap, levelRange, QUALITY_MODES, type QualityMode } from './view/quality';
import { QualityRuntime } from './view/qualityRuntime';
import { COLORS } from './view/ui';

export async function boot(platform: Platform): Promise<GameHandle> {
  // the URL switches; a release build reads only ?lang (core/switches.ts)
  const params = urlSwitches(location.search);
  // ?lang= (testing) over the player's pick over the device's language; a table that cannot be
  // fetched (offline) leaves English
  const want = detectLocale([params.get('lang'), platform.storage.getItem(LANG_KEY), ...platform.languages()]);
  // the language's table and the first battle's art come in while the renderer starts
  const table = loadLocale(want);
  const art = loadArt();
  // a returning player's game opens on the home screen, whose code is a chunk of its own
  const homeCode = platform.storage.getItem(SAVE_KEY) ? loadHome().catch(() => false) : null;
  // and the army of chapters 2-5 (game/armyLoad.ts), which a new player meets much later
  const armyCode = platform.storage.getItem(SAVE_KEY) ? loadArmyAll().catch(() => {}) : null;
  // the signed remote config table (remote/remoteBoot.ts): offline or slow, the launch runs on the
  // table kept from before or the built-in numbers
  const remote = startRemote(platform, params);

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
  const privacy = privacyFor(platform);
  const analytics = createAnalytics(platform, params, privacy);
  // the numbers for this whole launch, set before the first battle is built and before the first
  // event (session_start), so every event of the launch carries its cfg: track nothing above here
  await applyAtBoot(remote, analytics);
  const game = new Game(app, platform, params, analytics, privacy);
  webAdFree(platform, () => owns(game.save.iap, 'noads'));
  game.remote = remote;
  tapToSummon(game);
  listenKeys(game);
  // our own frame loop from here on: a frame rate and resolution the device keeps up with
  const mode = params.get('quality') as QualityMode;
  const quality = new QualityRuntime(app, levelRange(QUALITY_MODES.includes(mode) ? mode : 'auto', device(app)), () => game.calm(), () => game.place().place !== 'run', densityCap(platform.name));
  quality.onFault = game.fault;
  game.view.scenery = () => quality.governor.level;
  readFxTier(() => quality.settings.name);
  if (import.meta.env.DEV) Object.assign(window, { __game: game });
  platform.loaded();
  // the sound files load only after game_ready (Playgama 3.3.2)
  void game.audio.ready(platform.name);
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
  await Promise.all([homeCode, armyCode]);
  game.start();
  // one tab plays: an older one stops, keeps its save off the newer one's, and says why
  game.tabs = new TabLock(pageLink(window, platform.shelf === undefined), () => ((quality.stopped = true), game.audio.host(true), staleNotice(document.body)));
  // the first battle frame is on screen two animation frames later: the `loaded` checkpoint, and
  // the mark scripts/firstFrame.mjs times. Only then the art the first frame did not wait for,
  // so it does not share the line with the boot: screens built without it are built again.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      performance.mark('first_frame');
      loadedBeacon(platform, analytics);
      void restOfArt().then(() => game.artIn());
      // the result screen's and the claim shows' chunks, and the note a failed fetch shows
      prefetchChunks();
      whenHomeLate(() => game.refresh());
      void loadHome().then((late) => late && game.refresh(), () => {});
      // S18's potions' names and looks come with it: a home already up is drawn again
      void loadArmyAll().then(() => game.refresh(), () => {});
      // purchases paid and not handed out (a tab closed mid-purchase), where the host sells
      if (platform.payments) shopQuiet((m) => m.launch(game));
    }),
  );
  return gameHandle(game, platform.updates);
}
