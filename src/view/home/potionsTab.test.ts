// The potions tab: cards at one size however many rows there are, the rows past the page in a
// scrolling list; its upgrade hand level from the screen's margin on the outer columns, from the
// right on the middle one, up from under the button only where no card lies below, and never
// over the bar of tabs.
import '../layout/measure';
import { Container } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { newMeta } from '../../sim/meta';
import { HERO_KINDS, type HeroKind } from '../../sim/types';
import { boxIn } from './hintPlace';
import { NAV, RAIL, TOP } from './nav';
import { potionsTab, scrollPotions } from './potionsTab';
import { loggedActions } from './homeTestBits';

function tab(kind: HeroKind | null, wide = false, open: number = HERO_KINDS.length): { root: Container; bottom: number } {
  const m = newMeta();
  m.unlocked = HERO_KINDS.slice(0, open);
  const [w, h] = wide ? [1920, 1080] : [1080, 1920];
  const left = wide ? RAIL : 0;
  const top = wide ? TOP + 20 : TOP;
  const root = new Container();
  scrollPotions();
  potionsTab(root, m, loggedActions().act, { x: left, y: top, w: w - left, h: (wide ? h : h - NAV) - top, wide }, null, kind);
  return { root, bottom: wide ? h : h - NAV };
}

function hand(kind: HeroKind, wide = false): { hand: Container; price: { x: number; y: number; w: number; h: number }; bottom: number } {
  const { root, bottom } = tab(kind, wide);
  const found = root.getChildByLabel('hintHand', true) as Container;
  // in the hand's own units: the list's content, scrolled
  return { hand: found, price: boxIn(found.parent!, root.getChildByLabel(`price_${kind}`, true)!), bottom };
}

const scaleOf = (root: Container, kind: HeroKind): number => (root.getChildByLabel(`hero_${kind}`, true) as Container).scale.x;

describe('the potions tab hand', () => {
  it('points level from the left margin at the left column, from the right elsewhere', () => {
    for (const [i, kind] of HERO_KINDS.entries()) {
      const { hand: p, price } = hand(kind);
      const col = i % 3;
      expect(p.rotation, kind).toBeCloseTo(col === 0 ? Math.PI / 2 : -Math.PI / 2);
      // the fingertip on the button, the glove off to its side
      if (col === 0) expect(p.x, kind).toBeLessThan(price.x + price.w / 2);
      else expect(p.x, kind).toBeGreaterThan(price.x + price.w / 2);
    }
  });

  it('never hangs over the bar of tabs', () => {
    for (const kind of HERO_KINDS) {
      const { hand: p, bottom } = hand(kind);
      const b = p.getBounds();
      expect(b.y + b.height, kind).toBeLessThanOrEqual(bottom);
    }
  });

  it('opens the list with the hinted card and its hand in view', () => {
    for (const wide of [false, true]) {
      const last = HERO_KINDS[HERO_KINDS.length - 1];
      const { hand: p, bottom } = hand(last, wide);
      const b = p.getBounds();
      expect(b.y + b.height).toBeLessThanOrEqual(bottom);
      expect(b.y).toBeGreaterThan(0);
    }
  });

  it('keeps the cards one size however many rows there are, the wide rows evened out', () => {
    for (const wide of [false, true]) {
      const { root } = tab(null, wide);
      expect(scaleOf(root, 'fire')).toBeGreaterThanOrEqual(wide ? 0.67 : 0.8);
      expect(scaleOf(root, 'fire')).toBeCloseTo(scaleOf(tab(null, wide, 5).root, 'fire'));
      const ys = HERO_KINDS.map((k) => Math.round((root.getChildByLabel(`hero_${k}`, true) as Container).y));
      const perRow = [...new Set(ys)].map((y) => ys.filter((v) => v === y).length);
      if (wide) expect(Math.max(...perRow) - Math.min(...perRow)).toBeLessThanOrEqual(1);
      else expect(perRow.length).toBe(Math.ceil(HERO_KINDS.length / 3));
    }
  });

  it('draws no hand without a hint', () => {
    const m = newMeta();
    const root = new Container();
    potionsTab(root, m, loggedActions().act, { x: 0, y: TOP, w: 1080, h: 1920 - NAV - TOP, wide: false }, null, null);
    expect(root.children.some((c) => c.label === 'hintHand')).toBe(false);
  });
});
