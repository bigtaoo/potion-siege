// The cart and the beacon (parts.ts) as their art once it is in: one picture each instead of the
// code shapes, the beacon's lamp glowing over its own.

import { Graphics, Texture } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';

const art = new Map<string, Texture>();
vi.mock('../art', () => ({ enemyTexture: (kind: string) => art.get(kind) }));

// the test setup has the army's view in already: load parts.ts again over the mock
vi.resetModules();
const { beacon, cart } = await import('./parts');

function calls(draw: (g: Graphics) => void): { texture: number; fill: number } {
  const g = new Graphics();
  const tx = vi.spyOn(g, 'texture');
  const fill = vi.spyOn(g, 'fill');
  draw(g);
  return { texture: tx.mock.calls.length, fill: fill.mock.calls.length };
}

describe('the cart and the beacon', () => {
  it('are drawn in code until their art is in', () => {
    art.clear();
    expect(calls((g) => cart(g, 540, 900, 40)).texture).toBe(0);
    expect(calls((g) => beacon(g, 540, 300, 100, 1, 0.5)).texture).toBe(0);
  });

  it('are their art once it is in: the cart under its shadow, the beacon with its lamp glowing', () => {
    art.set('cart', Texture.WHITE);
    art.set('beacon', Texture.WHITE);
    // the shadow, then the picture
    expect(calls((g) => cart(g, 540, 900, 40))).toEqual({ texture: 1, fill: 1 });
    // the shadow and the glow, the picture between
    expect(calls((g) => beacon(g, 540, 300, 100, 1, 0.5))).toEqual({ texture: 1, fill: 2 });
  });

  it('draws their art whole, not as see-through as the shadow drawn before it', () => {
    art.set('cart', Texture.WHITE);
    art.set('beacon', Texture.WHITE);
    for (const draw of [(g: Graphics) => cart(g, 540, 900, 40), (g: Graphics) => beacon(g, 540, 300, 100, 1, 0.5)]) {
      const g = new Graphics();
      draw(g);
      const pic = g.context.instructions.find((i) => i.action === 'texture');
      expect((pic?.data as { alpha: number }).alpha).toBe(1);
    }
  });
});
