import type { Text } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { WallLoss } from './wallLoss';

const shown = (w: WallLoss) => (w.children as Text[]).filter((c) => c.visible);

describe('WallLoss', () => {
  it('shows nothing at first sight of the wall, then a red number where its potion ends on a loss', () => {
    const w = new WallLoss();
    w.update(1000, 300, 50, false, 0);
    expect(shown(w)).toHaveLength(0);
    w.update(960, 300, 50, false, 0.03);
    expect(shown(w).map((p) => [p.text, p.x, p.y])).toEqual([['-40', 300, 50]]);
    w.legible(1.4);
    w.update(960, 300, 50, false, 0.2);
    expect([w.scale.x, shown(w)[0].scale.x]).toEqual([1, 1.4]);
  });

  it('adds the blows of a few moments into one number, and starts another after', () => {
    const w = new WallLoss();
    w.update(1000, 0, 0, false, 0);
    w.update(990, 0, 0, false, 0.05);
    w.update(970, 0, 0, false, 0.05);
    expect(shown(w).map((p) => p.text)).toEqual(['-30']);
    w.update(970, 0, 0, false, 0.3);
    w.update(965, 10, 0, false, 0.05);
    expect(shown(w).map((p) => p.text).sort()).toEqual(['-30', '-5']);
  });

  it('rises, fades and goes; turned upright on a field turned on its side', () => {
    const w = new WallLoss();
    w.update(1000, 0, 0, true, 0);
    w.update(900, 0, 0, true, 0.01);
    const [p] = shown(w);
    w.update(900, 0, 0, true, 0.5);
    expect(p.rotation).toBeCloseTo(-Math.PI / 2);
    expect(p.pivot.y).toBeGreaterThan(20);
    w.update(900, 0, 0, true, 0.3);
    expect(p.alpha).toBeLessThan(1);
    w.update(900, 0, 0, true, 0.2);
    expect(shown(w)).toHaveLength(0);
  });

  it('reuses the oldest number when all are up, and a new battle clears them without a drop', () => {
    const w = new WallLoss();
    w.update(1000, 0, 0, false, 0);
    for (let i = 1; i <= 5; i++) w.update(1000 - i, 0, 0, false, 0.3);
    expect(shown(w)).toHaveLength(3);
    w.reset();
    expect(shown(w)).toHaveLength(0);
    w.update(400, 0, 0, false, 0.1);
    expect(shown(w)).toHaveLength(0);
  });
});
