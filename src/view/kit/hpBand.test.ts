import { describe, expect, it } from 'vitest';
import { hpBand } from './hpBand';
import { P } from './palette';

describe('hpBand', () => {
  it('reads green above half, amber down to a quarter, red below', () => {
    expect(hpBand(1)[0]).toBe(P.green);
    expect(hpBand(0.51)[0]).toBe(P.green);
    expect(hpBand(0.5)[0]).toBe(P.amber);
    expect(hpBand(0.26)).toEqual([P.amber, P.amberLight]);
    expect(hpBand(0.25)[0]).toBe(P.red);
    expect(hpBand(0)).toEqual([P.red, P.redLight]);
  });
});
