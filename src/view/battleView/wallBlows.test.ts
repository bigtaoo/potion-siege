import { describe, expect, it, vi } from 'vitest';
import { FxLayer } from './fxLayer';
import { FxLevel } from './fxLevel';
import { HEAVY, chips, wallBlow } from './wallBlows';

describe('wallBlow', () => {
  it('puffs dust in front of the enemy, heavier for the heavy kinds, and throws chips', () => {
    const fx = new FxLayer();
    const burst = vi.spyOn(fx, 'burst');
    const paint = vi.spyOn(fx, 'paint');
    wallBlow(fx, 300, 500, 30, 'grunt');
    expect(burst).toHaveBeenLastCalledWith(300, 530, 36, expect.any(Number), 0.22);
    wallBlow(fx, 300, 500, 60, 'brute');
    expect(burst.mock.calls[1][4]).toBe(0.35);
    expect(paint.mock.calls.filter(([ttl]) => ttl === 0.3).length).toBe(2);
    expect(HEAVY.has('boss')).toBe(true);
    expect(HEAVY.has('runner')).toBe(false);
  });

  it('throws three chips up off the wall and lets them fall back, fading', () => {
    const lv = new FxLevel();
    const at = (k: number) => {
      lv.begin();
      chips(lv, 100, 100, 1, 0, k);
      lv.end();
      return lv.getLocalBounds();
    };
    expect(at(0).height).toBeLessThan(10);
    expect(at(0.5).minY).toBeLessThan(96);
    // the last chip has faded out: the others lie back on the wall
    expect(at(0.999).minY).toBeCloseTo(96, 0);
    expect(lv.children.filter((c) => c.visible).length).toBe(3);
  });
});
