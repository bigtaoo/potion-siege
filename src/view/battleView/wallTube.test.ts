// The wall's health tube takes its potion from kit/hpBand.ts: green over half, amber down to a
// quarter, red below.
import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { P } from '../kit/palette';
import { healthTube } from '../stone';

/** The colours the tube fills with, in drawing order. */
function fills(frac: number): number[] {
  const g = new Graphics();
  healthTube(g, 0, 0, 800, 40, frac);
  return g.context.instructions
    .filter((i) => i.action === 'fill')
    .map((i) => (i.data as { style: { color: number } }).style.color);
}

describe('the wall health tube', () => {
  it('fills green, amber or red by the wall left', () => {
    expect(fills(1)[1]).toBe(P.green);
    expect(fills(0.4)[1]).toBe(P.amber);
    expect(fills(0.4)[2]).toBe(P.amberLight);
    expect(fills(0.2)[1]).toBe(P.red);
  });
});
