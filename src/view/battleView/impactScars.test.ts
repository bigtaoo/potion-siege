import type { Sprite } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { MAX_SCARS, SCAR_LIFE, Scars, scarTexture } from './impactScars';

const shown = (s: Scars) => s.children.filter((c) => c.visible) as Sprite[];

describe('the marks on the road', () => {
  it('stay 8-12 s, coming in and fading out, then go', () => {
    const s = new Scars();
    s.add('scorch', 300, 600, 60);
    s.update(0.05);
    expect(shown(s)[0].alpha).toBeLessThan(1);
    s.update(1);
    expect(shown(s)[0].alpha).toBe(1);
    expect(shown(s)[0].width).toBeCloseTo(120);
    let t = 1.05;
    let last = 1;
    while (shown(s).length) {
      last = shown(s)[0].alpha;
      s.update(0.1);
      t += 0.1;
    }
    expect(last).toBeLessThan(0.1);
    expect(t).toBeGreaterThanOrEqual(SCAR_LIFE[0]);
    expect(t).toBeLessThanOrEqual(SCAR_LIFE[1] + 0.1);
    expect(s.count).toBe(0);
  });

  it('run into one of a kind close by, growing it a little, and keep apart from other kinds', () => {
    const s = new Scars();
    s.add('frost', 300, 600, 60);
    for (let i = 0; i < 10; i++) s.add('frost', 310, 605, 60);
    s.add('acid', 300, 600, 60);
    s.add('frost', 800, 600, 60);
    s.update(1);
    expect(s.count).toBe(3);
    expect(shown(s)[0].width).toBeLessThanOrEqual(60 * 2 * 1.4 + 0.01);
    expect(shown(s)[0].width).toBeGreaterThan(120);
  });

  it('fade in their time under steady fire, and grow to at least the biggest hit in them', () => {
    const s = new Scars();
    s.add('scorch', 300, 600, 40);
    s.add('scorch', 300, 600, 100);
    s.update(0.1);
    expect(shown(s)[0].width).toBeGreaterThanOrEqual(200);
    // hit every half second on the same spot: the first mark still goes by SCAR_LIFE[1]
    let t = 0;
    while (t < SCAR_LIFE[1] + 0.5) {
      s.add('scorch', 300, 600, 40);
      s.update(0.5);
      t += 0.5;
    }
    expect(s.count).toBe(1);
    expect(shown(s)[0].width).toBeLessThan(200);
  });

  it('keep at most MAX_SCARS, the one nearest its end making way', () => {
    const s = new Scars();
    s.add('acid', 0, 0, 40);
    s.update(5);
    for (let i = 1; i <= MAX_SCARS; i++) s.add('scorch', i * 200, 500, 40);
    expect(s.count).toBe(MAX_SCARS);
    s.update(0.5);
    expect(shown(s).some((sp) => sp.x === 0)).toBe(false);
    s.clear();
    expect([s.count, shown(s).length]).toEqual([0, 0]);
  });

  it('stand in the plain white texture where there is no canvas, baked once', () => {
    expect(scarTexture('acid')).toBe(scarTexture('acid'));
  });
});
