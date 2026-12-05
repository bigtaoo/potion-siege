// The potions tab's upgrade hand: level from the screen's margin on the outer columns, from the
// right on the middle one, up from under the button only where no card lies below, and never
// over the bar of tabs.
import '../layout/measure';
import { Container } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { newMeta } from '../../sim/meta';
import { HERO_KINDS, type HeroKind } from '../../sim/types';
import { boxIn } from './hintPlace';
import { NAV, RAIL, TOP } from './nav';
import { potionsTab } from './potionsTab';
import { loggedActions } from './homeTestBits';

function hand(kind: HeroKind, wide = false): { hand: Container; price: { x: number; y: number; w: number; h: number }; bottom: number } {
  const m = newMeta();
  m.unlocked = [...HERO_KINDS];
  const [w, h] = wide ? [1920, 1080] : [1080, 1920];
  const left = wide ? RAIL : 0;
  const top = wide ? TOP + 20 : TOP;
  const root = new Container();
  potionsTab(root, m, loggedActions().act, { x: left, y: top, w: w - left, h: (wide ? h : h - NAV) - top, wide }, null, kind);
  const found = root.children.find((c) => c.label === 'hintHand') as Container;
  const card = root.children.find((c) => c.label === `hero_${kind}`) as Container;
  return { hand: found, price: boxIn(root, card.getChildByLabel(`price_${kind}`)!), bottom: wide ? h : h - NAV };
}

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

  it("comes up from under the button on the wide page's one row", () => {
    const { hand: p, price } = hand('fire', true);
    expect(p.rotation).toBe(0);
    expect(p.y).toBeGreaterThan(price.y);
  });

  it('draws no hand without a hint', () => {
    const m = newMeta();
    const root = new Container();
    potionsTab(root, m, loggedActions().act, { x: 0, y: TOP, w: 1080, h: 1920 - NAV - TOP, wide: false }, null, null);
    expect(root.children.some((c) => c.label === 'hintHand')).toBe(false);
  });
});
