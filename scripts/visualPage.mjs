// What the visual regression test (scripts/visual.mjs) runs inside the page: an init script that
// makes the game repeat itself, and the steps that put one scene on screen. Both are sent to
// Chrome as source text, so they use nothing from this module's scope.

/** Runs before any of the game's code, on every page: Math.random from a seed, a clock that
 *  stands still once the scene is set (Date at `t0` until then), and the game's frames in our hands
 *  from the moment boot hands out `window.__game` (DEV builds only, src/boot.ts). */
export function pageInit({ seed, t0, save }) {
  let state = seed >>> 0;
  // mulberry32
  Math.random = () => {
    visual.randoms++;
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const realNow = performance.now.bind(performance);
  // later than any page gets to before its scene is set (about 2.8 hours in)
  const FROZEN_AT = 10_000_000;
  let vt = null;
  let vt0 = 0;
  performance.now = () => (vt === null ? realNow() : vt);
  const RealDate = Date;
  const dateNow = () => t0 + (vt === null ? 0 : vt - vt0);
  class VisualDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(dateNow());
      else super(...args);
    }
    static now() {
      return dateNow();
    }
  }
  window.Date = VisualDate;
  // no sound: the engine (src/audio/engine.ts) draws on Math.random only for the sounds whose
  // buffers are in, and those come in when they come
  window.AudioContext = undefined;
  window.webkitAudioContext = undefined;
  if (save) localStorage.setItem('mb.save', save);
  const visual = {
    update: null,
    /** Math.random calls so far: two runs of a scene that drew differently say where they parted. */
    randoms: 0,
    reseed(n) {
      state = n >>> 0;
    },
    /** From here on the clock only moves by step(). It starts from the same number every time:
     *  from wherever the page's own clock was, the frames' sums round differently, and the 30 Hz
     *  battle loop (view/fixedStep.ts) then takes a step more or less on some frame. */
    freeze() {
      vt0 = vt = FROZEN_AT;
      window.__game.app.ticker.lastTime = vt;
    },
    /** n frames of `ms` each: the game's tick and Pixi's render, as the frame loop would run them. */
    step(n, ms = 1000 / 30) {
      for (let i = 0; i < n; i++) {
        vt += ms;
        visual.update(vt);
      }
    },
  };
  window.__visual = visual;
  let game = null;
  Object.defineProperty(window, '__game', {
    configurable: true,
    get: () => game,
    set(g) {
      game = g;
      const ticker = g.app.ticker;
      visual.update = ticker.update.bind(ticker);
      // the frame loop (view/qualityRuntime.ts) still calls this each frame: it now does nothing
      ticker.update = () => {};
    },
  });
}

/** A veteran's save (src/game/testWorld.ts veteran()): past the tutorial, the home guide and the chapter cards, stage 20.
 *  Without the cards, chapter 2's (game/storyBeats.ts) holds the battle 3 s and the battle scenes never run it. */
export async function veteranSave() {
  const [{ newMeta }, { GUIDE_LATER, CHAPTER_CARDS }, { WELCOME_GIFTS }] = await Promise.all([
    import('/src/sim/meta.ts'),
    import('/src/sim/guide.ts'),
    import('/src/sim/welcome.ts'),
  ]);
  const m = newMeta();
  m.runs = 8;
  m.tutorial = true;
  m.upgradeHint = true;
  m.cleared = 19;
  m.stage = 20;
  m.crystals = 100;
  m.achievements.stats.merges = 5;
  m.welcome.gifts = WELCOME_GIFTS.length;
  m.guide = [...GUIDE_LATER, ...CHAPTER_CARDS];
  return JSON.stringify(m);
}

/** Puts one scene on screen and returns its picture (a PNG data URL) and what the game says: { kind: 'home', tab } | { kind: 'battle' | 'skills'
 *  | 'win' | 'loss' }. Waits for every image the scene may ask for while the clock stands still. */
export async function runScene(scene) {
  const v = window.__visual;
  const g = window.__game;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // until nothing new has been fetched for a while and the page is idle: whatever came in has been
  // put to use before the next frame is stepped
  const settle = async () => {
    for (let n = -1, calm = 0; calm < 3; ) {
      await wait(150);
      const seen = performance.getEntriesByType('resource').length;
      calm = seen === n ? calm + 1 : 0;
      n = seen;
    }
    await new Promise((r) => requestIdleCallback(r, { timeout: 1000 }));
  };
  const [{ home }, { restOfArt }, { loadHome }] = await Promise.all([
    import('/src/game/homeScreen.ts'),
    import('/src/view/art.ts'),
    import('/src/view/Home.ts'),
  ]);
  await restOfArt();
  await loadHome();
  // the field's scenery (view/battleView/lightingLazy.ts) comes in after the first frame, and
  // draws its motes with Math.random when it does
  await g.view.field.scenery.load();
  await settle();
  v.freeze();
  v.reseed(1764);
  const ui = g.homeUi;
  ui.consentShown = true;
  ui.loginShown = g.today();
  ui.tab = scene.kind === 'home' ? scene.tab : 'battle';
  ui.picked = null;
  home(g);
  v.step(2);
  await settle();
  if (scene.kind !== 'home') {
    // the home screen's play button (homeScreen.ts), past its analytics and hints
    g.newBattle('again');
    g.menu.visible = false;
    g.menu.removeChildren().forEach((c) => c.destroy({ children: true }));
    g.root.visible = true;
    const b = g.battle;
    b.gold = 400;
    for (let i = 0; i < 6; i++) b.summon();
    v.step(2);
    await settle();
    v.step(70);
    if (scene.kind === 'skills') {
      b.gold += 1000;
      b.upgrade();
    } else if (scene.kind === 'win' || scene.kind === 'loss') {
      b.end(scene.kind === 'win');
    }
    v.step(2);
    await settle();
  }
  v.step(45);
  await settle();
  // read in the same task as the frame's render, while the drawing buffer still holds it
  v.step(1);
  const png = g.app.canvas.toDataURL('image/png');
  return { png, tab: ui.tab, menu: g.menu.visible, overlay: g.overlay.visible, result: g.battle?.result ?? null };
}
