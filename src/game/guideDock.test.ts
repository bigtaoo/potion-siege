// The chapter chest's line off the battle tab (view/home/guideDock.ts): the hand points at the
// battle tab's button and the line sits beside it in room the page gave up, on screens from a
// small phone to an ultrawide desktop: on the page, and over no button but the one it points at.
import '../view/layout/measure';
import type { Container } from 'pixi.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { gameDay } from '../sim/daily';
import { GUIDE_CHAPTERS } from '../sim/guide';
import { newMeta } from '../sim/meta';
import { boxIn, overlap, shownIn } from '../view/home/hintPlace';
import type { HomeTab } from '../view/home/types';
import { liveWorld } from './flowHelpers';
import { home } from './homeScreen';
import { englishPage } from './testWorld';

beforeAll(englishPage);

const SIZES = [
  [360, 640],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1920, 1080],
  [2560, 1080],
];

const TABS: HomeTab[] = ['potions', 'workshop', 'codex', 'shop'];

describe("the chapter chest's line off the battle tab", () => {
  it('docks by the battle button, on the page and over no other button', () => {
    const m = newMeta();
    Object.assign(m, { runs: 10, tutorial: true, cleared: 10, stage: 11, crystals: 0 });
    m.daily.lastClaim = gameDay(m, new Date());
    m.welcome.gifts = 99;
    m.guide = GUIDE_CHAPTERS.flat();
    const bad: string[] = [];
    let docked = 0;
    for (const [width, height] of SIZES) {
      const w = liveWorld(m, '', { width, height });
      w.frame();
      for (const tab of TABS) {
        w.game.homeUi.tab = tab;
        home(w.game, null);
        const fit = w.game.homeUi.menuFit!;
        const root: Container = w.game['menu'].children[0];
        const dock = root.getChildByLabel('guideDock', true);
        const at = `${width}x${height} ${tab}`;
        if (!dock) {
          bad.push(`${at}: no docked line`);
          continue;
        }
        docked++;
        const card = boxIn(root, dock.getChildByLabel('guideCard', true)!);
        if (card.x < 0 || card.y < 0 || card.x + card.w > fit.w || card.y + card.h > fit.h) {
          bad.push(`${at}: card ${[card.x, card.y, card.w, card.h].map(Math.round)} off page ${Math.round(fit.w)}x${Math.round(fit.h)}`);
        }
        const walk = (c: Container) => {
          if (!c.visible || c === dock || c.label === 'guideMark') return;
          if (c.eventMode === 'static' && c.label && c.label !== 'tab_battle') {
            // as far as it shows: a card scrolled out of its list is under nothing
            const b = shownIn(root, c);
            // a full-page catcher is no button
            if (b && b.w * b.h < fit.w * fit.h * 0.5 && overlap(card, b) > 0) bad.push(`${at}: card over ${c.label}`);
          }
          c.children.forEach((k) => walk(k as Container));
        };
        walk(root);
      }
    }
    expect(bad).toEqual([]);
    expect(docked).toBe(SIZES.length * TABS.length);
  });
});
