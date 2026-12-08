import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { BITS, CELL, drawBit, particleAtlas } from './particleAtlas';

describe('the particle atlas', () => {
  it('is not there without a canvas to bake it on, so the effects draw their shapes', () => {
    expect(particleAtlas()).toBeNull();
    expect(particleAtlas()).toBeNull();
  });

  it('draws every bit inside its own square', () => {
    for (const bit of BITS) {
      const g = new Graphics();
      drawBit(g, bit, CELL / 2, CELL / 2);
      const b = g.bounds;
      expect(b.width, bit).toBeGreaterThan(CELL * 0.2);
      expect(b.minX, bit).toBeGreaterThanOrEqual(0);
      expect(b.minY, bit).toBeGreaterThanOrEqual(0);
      expect(b.maxX, bit).toBeLessThanOrEqual(CELL);
      expect(b.maxY, bit).toBeLessThanOrEqual(CELL);
    }
  });
});
