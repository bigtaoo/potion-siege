// The battle tab's commander (battleTab.ts): painted once the art is in, as tall as the room
// between the stage card and the start button allows.
import '../layout/measure';
import { Container, Graphics, Sprite } from 'pixi.js';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { newMeta } from '../../sim/meta';
import { commanderTexture } from '../art';
import { fakeArt } from '../fakeArt';
import { P } from '../kit';
import { fillColors } from '../kit/kitTestBits';
import { battleTab } from './battleTab';
import type { HomeActions } from './types';

afterAll(() => vi.unstubAllGlobals());

const act = new Proxy({}, { get: () => vi.fn() }) as HomeActions;

function painted(h: number): Sprite[] {
  const root = new Container();
  battleTab(root, newMeta(), act, { x: 0, y: 150, w: 1080, h, wide: false }, '2026-10-28', false);
  return root.children.filter((c): c is Sprite => c instanceof Sprite && c.texture === commanderTexture());
}

describe('the commander on the battle tab', () => {
  it('stands painted on its feet once the art is in, and not in a room too low for it', async () => {
    expect(commanderTexture()).toBeUndefined();
    await fakeArt();
    const [s] = painted(1770);
    expect([s.anchor.x, s.anchor.y]).toEqual([0.5, 1]);
    expect(s.x).toBe(540);
    expect(s.scale.y).toBeGreaterThanOrEqual(160);
    expect(painted(700)).toEqual([]);
  });
});

/** The tab built for `m` on a tall page. */
function built(m = newMeta()): Container {
  const root = new Container();
  battleTab(root, m, act, { x: 0, y: 150, w: 1080, h: 1770, wide: false }, '2026-10-28', false);
  return root;
}

/** The stage arrows' medals, left then right: grey when that way holds no stage to go to. */
function arrowsOff(root: Container): boolean[] {
  const arrows = root.children.filter((c) => c instanceof Container && !(c instanceof Graphics) && c.children[0] instanceof Graphics && Math.abs(c.y - 230) < 1 && Math.abs(Math.abs(c.x - 540) - 340) < 1);
  return arrows.sort((a, b) => a.x - b.x).map((c) => fillColors(c.children[0] as Graphics).includes(P.off));
}

describe('the stage arrows and the fight button', () => {
  it('greys an arrow out only when there is no stage that way', () => {
    expect(arrowsOff(built())).toEqual([true, true]);
    const m = newMeta();
    m.cleared = 5;
    m.stage = 3;
    expect(arrowsOff(built(m))).toEqual([false, false]);
  });

  it('lets only a lit arrow take a tap', () => {
    const m = newMeta();
    m.cleared = 5;
    m.stage = 6;
    const arrows = built(m).children.filter((c) => c instanceof Container && !(c instanceof Graphics) && Math.abs(c.y - 230) < 1 && Math.abs(Math.abs(c.x - 540) - 340) < 1);
    expect(arrows.sort((a, b) => a.x - b.x).map((c) => c.eventMode === 'static')).toEqual([true, false]);
  });

  it('frames the green fight button in brass', () => {
    const root = built();
    const start = root.children.findIndex((c) => c.label === 'start');
    const frame = root.children[start - 1] as Graphics;
    expect(fillColors(frame).slice(0, 2)).toEqual([P.brassDark, P.brass]);
    expect(frame.getLocalBounds().width).toBeGreaterThan(root.children[start].width);
  });
});
