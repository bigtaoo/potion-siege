import { describe, expect, it, vi } from 'vitest';
import { BALANCE, type FlaskHit } from '../../sim/types';
import { flaskBurst, overWall } from './castFx';
import { CRIT, POP_SIZE } from './floaterPop';
import type { Floaters } from './floaters';
import { FxLayer } from './fxLayer';
import { WALL_TOP } from './wall';

/** The effects flaskBurst left, by what they are drawn over. */
function burst(y: number, at: { x: number; y: number; damage: number }[] = []) {
  const hits = at.map((h) => ({ killed: false, ...h }) as FlaskHit);
  const fx = new FxLayer();
  const push = vi.spyOn(fx, 'push');
  flaskBurst(fx, { show: vi.fn() } as unknown as Floaters, 500, y, BALANCE.commander.bomb.radius, hits);
  return push.mock.calls.map(([e]) => e.top === true);
}

describe('the bomb flash', () => {
  it('knows when a flash would reach over the wall', () => {
    expect(overWall(WALL_TOP - 100, 50)).toBe(false);
    expect(overWall(WALL_TOP - 100, 150)).toBe(true);
  });

  it('flashes over the heroes out on the field', () => {
    expect(burst(400, [{ x: 500, y: 400, damage: 10 }])).toEqual([true, true]);
  });

  it('flashes under the heroes by the wall, so the cells stay in sight', () => {
    expect(burst(WALL_TOP - 60, [{ x: 500, y: WALL_TOP - 20, damage: 10 }, { x: 500, y: 300, damage: 0 }])).toEqual([false, false, true]);
  });
});

describe('what the bomb dealt', () => {
  it('pops a hit well over the rest in gold, and shows the others plain', () => {
    const show = vi.fn();
    const hits = [10, 12, 40, 0].map((damage) => ({ x: 0, y: 0, damage, killed: false }));
    flaskBurst(new FxLayer(), { show } as unknown as Floaters, 500, 400, 100, hits);
    const shown = show.mock.calls.filter((c) => String(c[0]).startsWith('-'));
    expect(shown.map((c) => [c[0], c[3] === CRIT, c[5] === true])).toEqual([['-10', false, false], ['-12', false, false], ['-40', true, true]]);
    expect(shown[2][4]).toBe(POP_SIZE);
  });
});
