// What the trailer (scripts/trailer.mjs) runs inside the page: the game made ready once, then
// battles put on screen and their frames taken one by one at 30 fps. Sent to Chrome as source
// text, so it uses nothing from this module's scope. The clock, dice and frames are the visual
// test's (scripts/visualPage.mjs pageInit): a frame is the game's tick and Pixi's render, by hand.

/** Loads the art and the home, freezes the clock and puts `window.__trailer` on the page:
 *  battle(shot) fast-forwards a battle to the shot's start without drawing; frames(n, shot)
 *  plays n frames with the bot acting and returns them as JPEG data URLs. */
export async function trailerInit() {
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
  };
  const [{ home }, { restOfArt }, { loadHome }, { botAct }, { bossWavesFor }, { pickSkill }, { isBoss }] = await Promise.all([
    import('/src/game/homeScreen.ts'),
    import('/src/view/art.ts'),
    import('/src/view/Home.ts'),
    import('/src/sim/bot.ts'),
    import('/src/sim/waves.ts'),
    import('/src/game/skillOffer.ts'),
    import('/src/sim/types.ts'),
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
  ui.tab = 'battle';
  ui.picked = null;
  home(g, null);
  v.step(2);
  await settle();

  const bossLeft = (b) => {
    const boss = b.enemies.find((e) => isBoss(e.kind) && e.hp > 0);
    return boss ? boss.hp / boss.maxHp : 1;
  };
  const hold = (b) => {
    if (b.wall < b.wallMax * 0.6) b.wall = Math.max(b.wall, b.wallMax - (b.wallMax >> 3));
  };
  // the frames an offer has been up, and whether this shot's one held offer has been taken
  let held = 0;
  let taken = false;

  window.__trailer = {
    /** shot: { stage, lineup, wave?, into? (s into that wave), boss? (to the first boss wave),
     *  bossAt? (on until the boss has this share of its life left), keepWall? } */
    async battle(shot) {
      g.save.stage = shot.stage;
      g.save.lineup = shot.lineup;
      g.newBattle('again');
      g.overlay.hide();
      held = 0;
      taken = false;
      g.menu.visible = false;
      g.menu.removeChildren().forEach((c) => c.destroy({ children: true }));
      g.root.visible = true;
      g.hud.hint = false;
      await settle();
      const b = g.battle;
      const to = shot.boss ? bossWavesFor(shot.stage)[shot.boss - 1] : shot.wave;
      const going = () =>
        b.wave < to || b.waveTime < (shot.into ?? 0) * 30 || (shot.bossAt !== undefined && bossLeft(b) > shot.bossAt);
      for (let t = 0; b.result === null && going() && t < 30 * 900; t++) {
        if (t % 6 === 0) botAct(b);
        if (shot.keepWall) hold(b);
        b.step();
        if (b.choices) b.choose(b.choices[0]);
        b.drain();
      }
      g.hud.hint = false;
      // past the battle screen's slide in from the home
      v.step(30);
      await settle();
      return { wave: b.wave, waveTime: b.waveTime, result: b.result, boss: bossLeft(b), wall: b.wall / b.wallMax };
    },

    /** n frames of the battle on screen. shot: { every (bot acts each `every` frames), cards
     *  (frames the shot's first skill offer stays up; any other is taken before it is drawn), upgradeAt (frame to buy an
     *  upgrade on), castAt (frame to fill the commander's charge on), rich (a summon's gold before each act), keepWall, quality }. */
    frames(n, shot) {
      const b = g.battle;
      const out = [];
      for (let i = 0; i < n; i++) {
        if (b && b.result === null) {
          if (i === shot.upgradeAt && !b.choices) {
            b.gold = Math.max(b.gold, b.upgradeCost() + b.summonCost());
            b.upgrade();
          }
          if (i === shot.castAt) for (let k = 0; !b.canCast() && k < 1000; k++) b.charge++;
          if (b.choices) {
            if (++held >= (shot.cards ?? 0)) {
              pickSkill(g, b.choices[0]);
              held = 0;
              if (shot.cards) taken = true;
            }
          } else if (i % (shot.every ?? 8) === 0) {
            if (shot.rich) b.gold = Math.max(b.gold, b.summonCost());
            botAct(b);
          }
          if (shot.keepWall) hold(b);
        }
        v.step(1);
        // an offer the bot's upgrade opened this frame goes before it shows, unless it is the held one
        if (b && b.choices && (!shot.cards || taken)) pickSkill(g, b.choices[0]);
        g.app.render();
        out.push(g.app.canvas.toDataURL('image/jpeg', shot.quality ?? 0.92));
      }
      return { frames: out, result: b?.result ?? null, size: [g.app.canvas.width, g.app.canvas.height] };
    },
  };
}
