import { describe, expect, it } from 'vitest';
import { Bump, BUMP_TIME, NUMBER_BUMP, numeral } from './numerals';
import { P } from './palette';

describe('numerals', () => {
  it('outlines a number in the dark line, at least 4 thick, with its shadow down and right', () => {
    expect(numeral(16).stroke).toMatchObject({ color: P.line, width: 4 });
    expect(numeral(64).stroke).toMatchObject({ width: 8 });
    expect(numeral(40).dropShadow).toMatchObject({ color: P.shade, distance: 2, angle: Math.PI / 4 });
  });

  it('bumps up at a change and settles back over BUMP_TIME', () => {
    const b = new Bump();
    expect(b.moving).toBe(false);
    b.kick();
    expect(b.moving).toBe(true);
    expect(b.step(0)).toBeCloseTo(1 + NUMBER_BUMP);
    expect(b.step(BUMP_TIME / 2)).toBeCloseTo(1 + NUMBER_BUMP / 2);
    expect(b.at).toBeCloseTo(1 + NUMBER_BUMP / 2);
    expect(b.step(BUMP_TIME)).toBe(1);
    expect(b.moving).toBe(false);
  });
});
