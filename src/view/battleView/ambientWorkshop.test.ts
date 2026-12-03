import { Container, type Sprite } from 'pixi.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { turnView } from '../landView';
import { Workshop } from './ambientWorkshop';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('../media', async (real) => ({ ...(await real<typeof import('../media')>()), reducedMotion: () => motion.reduced }));

/** The light layer's sprites: the light pools, the flames, then the bubbles. */
const POOLS = 3;
const FLAMES = 6;

function lit(w: Workshop): { pools: Sprite[]; flames: Sprite[]; bubbles: Sprite[] } {
  const all = w.lit.children as Sprite[];
  return { pools: all.slice(0, POOLS), flames: all.slice(POOLS, POOLS + FLAMES), bubbles: all.slice(POOLS + FLAMES) };
}

function land(on: boolean): void {
  turnView(new Container(), on);
}

afterEach(() => {
  motion.reduced = false;
  land(false);
});

describe('the alchemy workshop behind a turned wall', () => {
  it('is hidden on an upright field and drawn on a turned one', () => {
    const w = new Workshop();
    w.update(0.1, 2);
    expect([w.g.visible, w.lit.visible]).toEqual([false, false]);
    expect(w.g.bounds.width).toBe(0);
    land(true);
    w.update(0.1, 2);
    expect([w.g.visible, w.lit.visible]).toEqual([true, true]);
    expect(w.g.bounds.width).toBeGreaterThan(0);
  });

  it('is turned back against the view, so it is drawn as the screen shows it', () => {
    const w = new Workshop();
    expect([w.g.rotation, w.lit.rotation]).toEqual([-Math.PI / 2, -Math.PI / 2]);
  });

  it('lays more boards when the floor reaches further, and draws them once', () => {
    land(true);
    const w = new Workshop();
    w.update(0.1, 2);
    const near = w.g.bounds.height;
    const clear = vi.spyOn(w.g, 'clear');
    w.update(0.1, 2);
    w.reach(-1);
    expect(clear).not.toHaveBeenCalled();
    w.reach(300);
    w.update(0.1, 2);
    expect(clear).toHaveBeenCalledTimes(1);
    expect(w.g.bounds.height).toBeGreaterThan(near);
  });

  it('flickers its flames and their light, and bubbles the brew, rising and fading', () => {
    land(true);
    const w = new Workshop();
    const { pools, flames, bubbles } = lit(w);
    const heights = new Set<number>();
    for (let k = 0; k < 8; k++) {
      w.update(0.07, 2);
      heights.add(flames[0].height);
      for (const p of pools) expect(p.alpha).toBeLessThan(0.25);
    }
    expect(heights.size).toBeGreaterThan(4);
    expect(bubbles.every((b) => b.visible)).toBe(true);
    const b = bubbles[0];
    w.update(0.01, 2);
    const [y, a] = [b.y, b.alpha];
    w.update(0.1, 2);
    if (b.alpha < a) expect(b.y).toBeLessThan(y);
    for (const s of bubbles) expect(s.alpha).toBeLessThanOrEqual(0.8);
  });

  it('holds still at the lowest level and for a player who asked for less motion', () => {
    land(true);
    for (const still of [() => 0, () => ((motion.reduced = true), 2)]) {
      const w = new Workshop();
      const { flames, bubbles } = lit(w);
      w.update(0.1, still());
      const h = flames[0].height;
      w.update(0.3, still());
      expect(flames[0].height).toBe(h);
      expect(bubbles.some((s) => s.visible)).toBe(false);
      motion.reduced = false;
    }
  });
});
