import { Texture } from 'pixi.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpriteLayer } from './art';

/** A canvas that records what is drawn on it, and Texture.from handing back one texture. */
function fakeCanvas() {
  const calls: string[] = [];
  const ctx = {
    fillStyle: '',
    globalCompositeOperation: 'source-over',
    beginPath: () => calls.push('path'),
    moveTo: () => calls.push('move'),
    lineTo: () => calls.push('line'),
    closePath: () => calls.push('close'),
    arc: () => calls.push('arc'),
    ellipse: () => calls.push(`ellipse ${ctx.globalCompositeOperation}`),
    fill: () => calls.push('fill'),
  };
  const canvas = { width: 0, height: 0, getContext: () => ctx };
  const make = vi.fn(() => canvas);
  vi.stubGlobal('document', { createElement: make });
  const baked = new Texture({ source: Texture.WHITE.source });
  const from = vi.spyOn(Texture, 'from').mockReturnValue(baked);
  vi.resetModules();
  return { calls, ctx, canvas, make, from, baked };
}

describe('the glass\'s baked textures', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('bakes the surface line once: a white half ellipse with its top cut away', async () => {
    const f = fakeCanvas();
    const { crescentTexture } = await import('./potionGlass');
    expect(crescentTexture()).toBe(f.baked);
    expect(crescentTexture()).toBe(f.baked);
    expect(f.make).toHaveBeenCalledOnce();
    expect(f.from).toHaveBeenCalledWith(f.canvas);
    expect([f.canvas.width, f.canvas.height, f.ctx.fillStyle]).toEqual([128, 22, '#fff']);
    expect(f.calls.filter((c) => c.startsWith('ellipse'))).toEqual(['ellipse source-over', 'ellipse destination-out']);
  });

  it('bakes the shadow\'s disc once, and lays none for a figure with no width or alpha', async () => {
    const f = fakeCanvas();
    const { footShadow } = await import('./battleView/footShadow');
    const layer = new SpriteLayer();
    layer.begin();
    footShadow(layer, 0, 0, 0, 1);
    footShadow(layer, 0, 0, 80, 0);
    expect(f.make).not.toHaveBeenCalled();
    footShadow(layer, 0, 0, 80, 1);
    footShadow(layer, 50, 0, 80, 1);
    layer.end();
    expect(f.make).toHaveBeenCalledOnce();
    expect([f.canvas.width, f.calls]).toEqual([64, ['path', 'arc', 'fill']]);
    expect(layer.children.filter((s) => s.visible).map((s) => (s as { texture?: Texture }).texture)).toEqual([f.baked, f.baked]);
  });

  it('bakes the ring of rays once, a tapering triangle per ray, and lays none with no aura', async () => {
    const f = fakeCanvas();
    const { RAYS, ultRays } = await import('./battleView/ultRays');
    const layer = new SpriteLayer();
    layer.begin();
    ultRays(layer, 0, 0, 0, 1, 1);
    ultRays(layer, 0, 0, 64, 1, 0);
    expect(f.make).not.toHaveBeenCalled();
    ultRays(layer, 0, 0, 64, 1, 1);
    ultRays(layer, 9, 0, 64, 2, 1);
    layer.end();
    expect(f.make).toHaveBeenCalledOnce();
    expect(f.canvas.width).toBe(256);
    expect(f.calls.filter((c) => c === 'fill').length).toBe(RAYS.count);
    expect(f.calls.filter((c) => c === 'line').length).toBe(2 * RAYS.count);
    expect(layer.children.filter((s) => s.visible).length).toBe(2);
  });
});
