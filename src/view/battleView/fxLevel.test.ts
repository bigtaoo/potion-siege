import { Graphics, Sprite, Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { FxLayer } from './fxLayer';
import { FxLevel } from './fxLevel';

const kinds = (lv: FxLevel) => lv.children.filter((c) => c.visible).map((c) => (c instanceof Sprite ? 'S' : c instanceof Graphics ? 'G' : '?'));

describe('a level of the effects', () => {
  it('keeps the drawings in the order they came, discs and squares as sprites between the shapes', () => {
    const lv = new FxLevel(() => Texture.WHITE);
    lv.begin();
    lv.g.circle(0, 0, 10).stroke({ width: 2, color: 0 });
    lv.g.rect(0, 0, 5, 5).fill(0);
    lv.disc(100, 50, 20, 0xff0000, 0.5);
    lv.rect(10, 20, 8, 6, 0x00ff00, 1);
    lv.g.circle(0, 0, 4).fill(0);
    lv.end();
    expect(kinds(lv)).toEqual(['G', 'S', 'S', 'G']);
    const disc = lv.children[1] as Sprite;
    expect([disc.x, disc.y, disc.width, disc.height, disc.tint, disc.alpha]).toEqual([100, 50, 40, 40, 0xff0000, 0.5]);
    const b = lv.children[2].getBounds();
    expect([b.minX, b.minY, b.width, b.height]).toEqual([10, 20, 8, 6]);
  });

  it('reuses its children the next frame, hides what it did not use, and swaps a child of the other kind', () => {
    const lv = new FxLevel(() => Texture.WHITE);
    lv.begin();
    lv.disc(0, 0, 5, 0, 1);
    lv.g.circle(0, 0, 4).fill(0);
    lv.disc(0, 0, 5, 0, 1);
    lv.end();
    const [first, second] = lv.children;
    lv.begin();
    lv.disc(0, 0, 5, 0, 1);
    lv.disc(0, 0, 5, 0, 1);
    lv.end();
    expect(lv.children[0]).toBe(first);
    expect(lv.children[1]).not.toBe(second);
    expect(kinds(lv)).toEqual(['S', 'S']);
    expect(lv.children.length).toBe(3);
    // nothing faint or flat is put up
    lv.begin();
    lv.disc(0, 0, 0, 0, 1);
    lv.rect(0, 0, 4, 4, 0, 0);
    lv.end();
    expect(kinds(lv)).toEqual([]);
  });

  it('draws circles where there is no baked disc', () => {
    const lv = new FxLevel(() => null);
    lv.begin();
    lv.disc(0, 0, 5, 0, 1);
    lv.disc(20, 0, 5, 0, 1);
    lv.end();
    expect(kinds(lv)).toEqual(['G']);
    expect((lv.children[0] as Graphics).context.instructions.length).toBe(2);
  });
});

describe('the bursts', () => {
  it('fade out as sprites and are kept for the next burst', () => {
    const fx = new FxLayer(() => Texture.WHITE);
    fx.burst(100, 100, 50, 0xffffff, 0.2);
    fx.update(0.1);
    const s = fx.mid.children[0] as Sprite;
    expect(s.alpha).toBeCloseTo(0.225);
    expect(s.width).toBeCloseTo(95);
    fx.update(0.2);
    expect(kinds(fx.mid)).toEqual([]);
    fx.burst(0, 0, 10, 0, 0.2);
    fx.update(0.01);
    expect(kinds(fx.mid)).toEqual(['S']);
  });
});
