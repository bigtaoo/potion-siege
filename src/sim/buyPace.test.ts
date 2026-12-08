import { describe, expect, it } from 'vitest';
import { buysLeft, buysMade, paceHeld } from './buyPace';
import { raiseHero, buyWorkshop, newMeta } from './meta';
import { BALANCE } from './types';

const PACE = BALANCE.meta.pace;

describe('the first battles\' buying pace', () => {
  it('counts potion levels past the first and workshop levels as buys', () => {
    const m = newMeta();
    expect(buysMade(m)).toBe(0);
    m.heroes.fire = 3;
    m.workshop.wall = 2;
    expect(buysMade(m)).toBe(4);
  });

  it('lets anything through before the first battle and after the pace\'s last', () => {
    const m = newMeta();
    expect(buysLeft(m)).toBe(Infinity);
    m.runs = PACE.battles + 1;
    m.heroes.fire = 20;
    expect(buysLeft(m)).toBe(Infinity);
    expect(paceHeld(m)).toBe(false);
  });

  it('opens perBattle buys for every battle played, won or lost', () => {
    const m = newMeta();
    m.crystals = 5000;
    m.runs = 1;
    expect(buysLeft(m)).toBe(PACE.perBattle);
    for (let i = 0; i < PACE.perBattle; i++) expect(raiseHero(m, 'fire')).toBe(true);
    expect(paceHeld(m)).toBe(true);
    m.runs = 2;
    expect(buysLeft(m)).toBe(PACE.perBattle);
    expect(buyWorkshop(m, 'wall')).toBe(true);
    expect(buysLeft(m)).toBe(PACE.perBattle - 1);
    // never below none, however much an older save bought
    m.heroes.ice = 10;
    expect(buysLeft(m)).toBe(0);
  });

  it('holds back one or two buys at a time, not the five battle 1 used to pay for', () => {
    expect(PACE.perBattle).toBeGreaterThanOrEqual(1);
    expect(PACE.perBattle).toBeLessThanOrEqual(2);
  });
});
