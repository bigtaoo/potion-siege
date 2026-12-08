import { describe, expect, it } from 'vitest';
import { battleSetup, newMeta } from '../sim/meta';
import { endlessSetup } from '../sim/endless';
import { hardSetup } from '../sim/stars';
import { canHurry, nextSpeed, wonBefore } from './battleSpeed';

describe('battleSpeed', () => {
  it('is not offered in the first battle, then in every one', () => {
    const m = newMeta();
    expect(canHurry(m)).toBe(false);
    m.runs = 1;
    expect(canHurry(m)).toBe(true);
  });

  it('steps ×1 → ×2 → ×3 → ×1', () => {
    expect([nextSpeed(1), nextSpeed(2), nextSpeed(3)]).toEqual([2, 3, 1]);
  });
});

describe('wonBefore', () => {
  it('a stage won before, on its mode; never endless', () => {
    const m = newMeta();
    m.cleared = 3;
    expect(wonBefore(m, battleSetup(m, 3))).toBe(true);
    expect(wonBefore(m, battleSetup(m, 4))).toBe(false);
    expect(wonBefore(m, hardSetup(battleSetup(m, 2)))).toBe(false);
    m.stars.hard[1] = 1;
    expect(wonBefore(m, hardSetup(battleSetup(m, 2)))).toBe(true);
    m.cleared = 50;
    expect(wonBefore(m, endlessSetup(m))).toBe(false);
  });
});
