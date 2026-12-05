// The guide's hand: where each side puts it, and of the sides on offer the one that covers least
// and stays on the page.
import '../layout/measure';
import { describe, expect, it } from 'vitest';
import { handAt, leastHand, type Box, type Side } from './guideMark';

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const PAGE = box(0, 0, 1080, 2280);

describe('the guide hand', () => {
  it('leans the slanted four off to their side, over or under the button', () => {
    const r = box(400, 1000, 200, 100);
    const at = (s: Side) => handAt(r, s);
    expect(at('aboveLeft').x).toBeLessThan(at('aboveRight').x);
    expect(at('belowLeft').x).toBeLessThan(at('belowRight').x);
    expect(at('aboveLeft').y).toBeLessThan(at('belowLeft').y);
    // over it the hand points down, under it up, each slanted the way it leans
    expect(at('aboveRight').rotation).toBeGreaterThan(Math.PI);
    expect(at('aboveLeft').rotation).toBeLessThan(Math.PI);
    expect(at('belowRight').rotation).toBeLessThan(0);
    expect(at('belowLeft').rotation).toBeGreaterThan(0);
  });

  it('points level at the button from its right (`side`) or its left (`sideLeft`)', () => {
    const r = box(400, 1000, 200, 100);
    const right = handAt(r, 'side');
    const left = handAt(r, 'sideLeft');
    expect(left.x).toBeLessThan(right.x);
    expect(left.y).toBe(right.y);
    expect(left.rotation).toBeCloseTo(Math.PI / 2);
    expect(right.rotation).toBeCloseTo(-Math.PI / 2);
    // both fingertips on the button
    for (const at of [left, right]) {
      expect(at.x).toBeGreaterThan(r.x);
      expect(at.x).toBeLessThan(r.x + r.w);
    }
  });

  it('takes the side that covers least, and never one off the page', () => {
    const r = box(400, 1000, 200, 100);
    // a kept-clear name right under the button: the hand comes from above
    const under = [{ box: box(300, 1100, 400, 400), weight: 10 }];
    expect(leastHand(r, ['below', 'above'], PAGE, under)).toBe('above');
    // nothing in the way: the first on offer
    expect(leastHand(r, ['below', 'above'], PAGE, [])).toBe('below');
    // a button at the foot of the page: from below the hand would hang off it
    const foot = box(400, PAGE.h - 110, 200, 100);
    expect(leastHand(foot, ['below', 'above'], PAGE, [])).toBe('above');
  });
});
