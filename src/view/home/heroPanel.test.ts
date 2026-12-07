// A potion's panel (heroPanel.ts) in a long language: it grows past MIN_H to hold its body, and the
// next level's line and the buy button stay under the four late tiles.
import '../layout/measure';
import { Container } from 'pixi.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadLocale, setLocale } from '../../i18n';
import { newMeta } from '../../sim/meta';
import { HERO_KINDS, type HeroKind } from '../../sim/types';
import { lightPanel, PillButton } from '../kit';
import { heroPanel } from './heroPanel';
import { boxIn } from './hintPlace';
import { loggedActions, PHONE } from './homeTestBits';

beforeAll(async () => {
  expect(await loadLocale('de')).toBe(true);
  setLocale('de');
});
afterAll(() => setLocale('en'));

/** The panel's board height, the late tiles' foot and the buy button's top, in the board's units. */
function laid(kind: HeroKind, lv: number): { h: number; tiles: number; buy: number } {
  const m = newMeta();
  m.unlocked = [...HERO_KINDS];
  m.heroes[kind] = lv;
  const panel = heroPanel(m, loggedActions().act, kind, PHONE);
  const board = panel.children[1] as Container;
  const all: Container[] = [];
  const walk = (c: Container) => {
    all.push(c);
    for (const k of c.children) walk(k as Container);
  };
  walk(board);
  const tiles = Math.max(...all.filter((c) => c.label?.startsWith('late_')).map((c) => boxIn(board, c)).map((b) => b.y + b.h));
  const buy = all.find((c) => c instanceof PillButton);
  return { h: board.children[0].getLocalBounds().height, tiles, buy: buy ? boxIn(board, buy).y : Infinity };
}

describe('a potion panel in German', () => {
  it('keeps the buy button under the late tiles for every potion', () => {
    for (const kind of HERO_KINDS) {
      const { tiles, buy } = laid(kind, 1);
      expect(buy, kind).toBeGreaterThan(tiles);
    }
  });

  it('grows past its least height where the milestone lines run long', () => {
    // the board as drawn at the least height, its edge stroke included
    const least = lightPanel(940, 1700).getLocalBounds().height;
    expect(Math.max(...HERO_KINDS.map((k) => laid(k, 1).h))).toBeGreaterThan(least);
  });
});
