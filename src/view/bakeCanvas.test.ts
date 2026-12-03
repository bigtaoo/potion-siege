import { afterEach, describe, expect, it, vi } from 'vitest';
import { bakeCanvas } from './bakeCanvas';

describe('a canvas to bake on', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is none with no page to draw on', () => {
    expect(bakeCanvas(64)).toBeNull();
  });

  it('is none where the page has no 2d drawing', () => {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
    expect(bakeCanvas(64)).toBeNull();
  });

  it('is the size asked for, square unless told otherwise', () => {
    const ctx = {};
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
    const a = bakeCanvas(64);
    expect([a?.c.width, a?.c.height, a?.ctx]).toEqual([64, 64, ctx]);
    const b = bakeCanvas(128, 20);
    expect([b?.c.width, b?.c.height]).toEqual([128, 20]);
  });
});
