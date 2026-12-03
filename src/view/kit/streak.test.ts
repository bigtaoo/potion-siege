import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { fillColors } from './kitTestBits';
import { P } from './palette';
import { bounce, BOUNCE_TIME, brassGear, streakStyle } from './streak';

describe('the streak look', () => {
  it('counts in gold in a thick dark line', () => {
    expect(streakStyle(72)).toMatchObject({ fill: P.gold, stroke: { color: P.line, width: 72 / 7 } });
    expect(streakStyle(20).stroke).toMatchObject({ width: 6 });
  });

  it('draws the gear in brass, lit and hubbed', () => {
    expect(fillColors(brassGear(new Graphics(), 0, 0, 30, 0))).toEqual([P.brass, P.brassLight, P.brassDark]);
  });

  it('bounces up at once, dips below 1 and settles', () => {
    expect(bounce(0, 0.25)).toBeCloseTo(1.25);
    expect(bounce(0.09, 0.25)).toBeLessThan(1);
    expect(bounce(BOUNCE_TIME, 0.8)).toBe(1);
  });
});
