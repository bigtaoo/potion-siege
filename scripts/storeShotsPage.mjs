// What the store screenshots (scripts/storeShots.mjs) run inside the page: a late player's save
// and the steps that put one store scene on screen. Both are sent to Chrome as source text, so
// they use nothing from this module's scope. The page's clock, dice and frames are the visual
// test's (scripts/visualPage.mjs pageInit): the same scene draws the same in every language.

/** A player in chapter 3 with every potion open and levelled: what the store pages promise. */
export async function storeSave() {
  const [{ newMeta }, { GUIDE_LATER, GUIDE_ONCE }, { WELCOME_GIFTS }, { HERO_KINDS, LINEUP }, { migrateCards }] = await Promise.all([
    import('/src/sim/meta.ts'),
    import('/src/sim/guide.ts'),
    import('/src/sim/welcome.ts'),
    import('/src/sim/types.ts'),
    import('/src/sim/cardSave.ts'),
  ]);
  const m = newMeta();
  m.runs = 40;
  m.tutorial = true;
  m.upgradeHint = true;
  m.cleared = 23;
  m.stage = 24;
  m.bestWave = 10;
  m.crystals = 1860;
  m.achievements.stats.merges = 400;
  // every reaction found long ago: no "new reaction" line over the field
  for (const id of Object.keys(m.achievements.stats.reactions)) m.achievements.stats.reactions[id] = 30;
  m.welcome.gifts = WELCOME_GIFTS.length;
  // every guide step and one-time tip seen, the idle hands off: the pictures show the game, not its help
  m.guide = [...GUIDE_LATER, ...GUIDE_ONCE];
  m.sound.hints = false;
  m.unlocked = HERO_KINDS.filter((k) => !LINEUP.includes(k));
  // levels 9-22, the first potions the furthest along
  HERO_KINDS.forEach((k, i) => (m.heroes[k] = Math.max(9, 22 - ((i * 5) % 14))));
  m.cards = migrateCards(m, () => true);
  return JSON.stringify(m);
}

/** Puts one store scene on screen and returns its picture (a PNG data URL, at the page's full
 *  device pixel ratio) and what the game says, as scripts/visualPage.mjs runScene does. A scene:
 *  { kind: 'home', tab, panel? } | { kind: 'battle' | 'skills', stage, wave } | { kind: 'boss', stage }. */
export async function runStoreScene(scene) {
  const v = window.__visual;
  const g = window.__game;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const settle = async () => {
    for (let n = -1, calm = 0; calm < 3; ) {
      await wait(150);
      const seen = performance.getEntriesByType('resource').length;
      calm = seen === n ? calm + 1 : 0;
      n = seen;
    }
    await new Promise((r) => requestIdleCallback(r, { timeout: 1000 }));
  };
  const [{ home }, { restOfArt }, { loadHome }, { botAct }, { bossWavesFor }] = await Promise.all([
    import('/src/game/homeScreen.ts'),
    import('/src/view/art.ts'),
    import('/src/view/Home.ts'),
    import('/src/sim/bot.ts'),
    import('/src/sim/waves.ts'),
  ]);
  await restOfArt();
  await loadHome();
  await g.view.field.scenery.load();
  await settle();
  v.freeze();
  v.reseed(1764);
  const ui = g.homeUi;
  ui.consentShown = true;
  ui.loginShown = g.today();
  ui.tab = scene.kind === 'home' ? scene.tab : 'battle';
  ui.picked = null;
  home(g, scene.kind === 'home' ? (scene.panel ?? null) : null);
  v.step(2);
  await settle();
  if (scene.kind !== 'home') {
    g.save.stage = scene.stage;
    g.save.lineup = scene.lineup;
    g.newBattle('again');
    g.menu.visible = false;
    g.menu.removeChildren().forEach((c) => c.destroy({ children: true }));
    g.root.visible = true;
    await settle();
    const b = g.battle;
    // the battle played by the balance bot, the sim alone: the view catches up on the frames after.
    // The bot is no player for chapter 3, so the wall is kept up: the pictures show a fight, not its end
    const to = scene.kind === 'boss' ? bossWavesFor(scene.stage)[0] - 1 : scene.wave;
    for (let t = 0; b.result === null && (b.wave < to || b.waveTime < (scene.into ?? 20) * 30) && t < 30 * 600; t++) {
      if (t % 6 === 0) botAct(b);
      b.wall = Math.max(b.wall, b.wallMax - (b.wallMax >> 6));
      b.step();
      if (b.choices) b.choose(b.choices[0]);
      b.drain();
    }
    v.step(2);
    await settle();
    if (scene.kind === 'boss') {
      // through the boss wave's banner, drawn frame by frame
      for (let i = 0; i < 900 && b.wave < to + 1; i++) {
        if (i % 6 === 0) botAct(b);
        b.wall = Math.max(b.wall, b.wallMax - (b.wallMax >> 6));
        v.step(1);
      }
      // on into the fight with the bot still playing: no idle charge left full, no wall let go
      for (let i = 0; i < (scene.after ?? 40); i++) {
        if (i % 6 === 0 && b.result === null) botAct(b);
        b.wall = Math.max(b.wall, b.wallMax - (b.wallMax >> 6));
        v.step(1);
      }
    } else {
      v.step(60);
    }
    if (scene.kind === 'skills') {
      b.gold += 1000;
      b.upgrade();
      v.step(2);
    }
    await settle();
  }
  v.step(45);
  await settle();
  // the game draws a battle at its level's resolution: the store picture at the page's full one
  const r = g.app.renderer;
  r.resize(g.app.screen.width, g.app.screen.height, window.devicePixelRatio);
  g.app.render();
  const png = g.app.canvas.toDataURL('image/png');
  const b = g.battle;
  return {
    png,
    tab: ui.tab,
    menu: g.menu.visible,
    overlay: g.overlay.visible,
    result: b?.result ?? null,
    wave: b?.wave ?? 0,
    size: [g.app.canvas.width, g.app.canvas.height],
  };
}
