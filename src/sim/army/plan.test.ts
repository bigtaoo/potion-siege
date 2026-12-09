// Where the new army comes in (plan.ts): no dice, a kind's share of the crowd adding up spawn by
// spawn, the debut wave's every sixth, the mortars at fixed times, and the forecast.

import { describe, expect, it } from 'vitest';
import { ARMY_FROM } from '../armyHooks';
import { Prng } from '../math/prng';
import { BALANCE, type EnemyKind } from '../types';
import { endlessChapter, planWave, type Spawn } from '../waves';
import A from './army.json';
import { chapterOf, kinds, mixOf, plan } from './plan';

const E = BALANCE.enemies;
const grunts = (n: number): Spawn[] => Array.from({ length: n }, (_, i) => ({ at: i * 10, kind: 'grunt' as const, hp: 1000, gold: 1000 }));
const count = (spawns: Spawn[], kind: EnemyKind): number => spawns.filter((s) => s.kind === kind).length;
const hpOf = (): number => 5000;

describe('the army mix', () => {
  it('leaves chapter 1 alone', () => {
    for (let stage = 1; stage <= 10; stage++) for (let wave = 1; wave <= 10; wave++) expect(mixOf(wave, stage, false)).toEqual({ shares: [], mortars: 0 });
  });

  it('debuts each kind on wave 2 of its chapter\'s second stage, and only there', () => {
    expect(mixOf(2, 12, false).debut).toBe('mole');
    expect(mixOf(1, 12, false).debut).toBeUndefined();
    expect(mixOf(3, 12, false).debut).toBeUndefined();
    expect(mixOf(2, 22, false).debut).toBe('shield');
    expect(mixOf(2, 42, false).debut).toBe('egg');
    expect(mixOf(2, 32, false)).toMatchObject({ debut: 'mortar', mortars: 1 });
  });

  it('brings each kind for good from its stage and wave, its share growing to the chapter\'s top', () => {
    expect(mixOf(1, 13, false).shares).toEqual([]);
    const [lo, hi] = A.shares[1].mole as number[];
    expect(mixOf(2, 13, false).shares).toEqual([['mole', Math.round(lo * 1000)]]);
    expect(mixOf(2, 20, false).shares).toEqual([['mole', Math.round(hi * 1000)]]);
    const mid = mixOf(2, 16, false).shares[0][1];
    expect(mid).toBeGreaterThan(lo * 1000);
    expect(mid).toBeLessThan(hi * 1000);
    expect(mixOf(2, 21, false).shares.map(([k]) => k)).toEqual(['mole']);
    expect(mixOf(2, 23, false).shares.map(([k]) => k).sort()).toEqual(['mole', 'shield']);
  });

  it('sends the mortars from their stage and wave, two of them late in chapter 4', () => {
    const from = ARMY_FROM.mortar!;
    expect(mixOf(from.wave - 1, from.stage, false).mortars).toBe(0);
    expect(mixOf(from.wave, from.stage, false).mortars).toBe(A.mortars[3]);
    expect(mixOf(from.wave, A.mortarsTwoFrom, false).mortars).toBe(2 * A.mortars[3]);
    expect(mixOf(from.wave, 45, false).mortars).toBe(A.mortars[4]);
  });

  it('gives an endless wave its band\'s chapter at its top, mortars and all', () => {
    for (let wave = 1; wave <= 60; wave++) {
      expect(chapterOf(1, wave, true)).toBe(endlessChapter(wave));
      const ch = endlessChapter(wave);
      const mix = mixOf(wave, 1, true);
      expect(mix.debut).toBeUndefined();
      expect(mix.shares.length).toBe(Object.keys(A.shares[ch - 1]).length);
      expect(mix.mortars).toBe(ch < 2 ? 0 : A.mortars[ch - 1] * (ch === 4 ? 2 : 1));
    }
  });
});

describe('planning a wave', () => {
  it('turns every sixth of the crowd into the debut kind, as tough as it is to a grunt and paying what the grunt did', () => {
    const spawns = grunts(18);
    plan(spawns, 2, 12, false, hpOf, 600);
    expect(spawns.map((s) => s.kind === 'mole')).toEqual(Array.from({ length: 18 }, (_, i) => (i + 1) % A.every === 0));
    const mole = spawns.find((s) => s.kind === 'mole')!;
    expect(mole.hp).toBe(Math.round((1000 * Math.round(E.mole.hp * 1000)) / Math.round(E.grunt.hp * 1000)));
    expect(mole.gold! * E.mole.gold).toBeCloseTo(1000 * E.grunt.gold, -1);
  });

  it('turns as many grunts as the shares add up to, no dice', () => {
    const spawns = grunts(100);
    plan(spawns, 2, 20, false, hpOf, 600);
    expect(count(spawns, 'mole')).toBe(Math.round(100 * (A.shares[1].mole as number[])[1]));
    const again = grunts(100);
    plan(again, 2, 20, false, hpOf, 600);
    expect(again).toEqual(spawns);
  });

  it('leaves the bosses, the ornithopters and the winders be', () => {
    const spawns: Spawn[] = [
      ...grunts(10).map((s) => ({ ...s, kind: 'flyer' as const })),
      { at: 0, kind: 'tripod', hp: 1000 },
      { at: 0, kind: 'winder', hp: 1000 },
    ];
    plan(spawns, 2, 22, false, hpOf, 600);
    expect(count(spawns, 'shield')).toBe(0);
  });

  it('adds the mortars at their fixed times, in time order', () => {
    const spawns = grunts(30);
    plan(spawns, 3, A.mortarsTwoFrom, false, hpOf, 1000);
    const mortars = spawns.filter((s) => s.kind === 'mortar');
    expect(mortars.map((s) => s.at)).toEqual(A.mortar.at.slice(1, 3).map((t) => Math.trunc(1000 * t)).sort((a, b) => a - b));
    expect(mortars.every((s) => s.hp === 5000)).toBe(true);
    expect(spawns.map((s) => s.at)).toEqual([...spawns.map((s) => s.at)].sort((a, b) => a - b));
  });

  it('plans a whole wave the same each time from the same dice', () => {
    expect(planWave(5, new Prng(7), 47)).toEqual(planWave(5, new Prng(7), 47));
    expect(count(planWave(5, new Prng(7), 47), 'egg')).toBeGreaterThan(0);
  });
});

describe('the forecast', () => {
  it('names the kinds that can come, the mites with the eggs', () => {
    const list: EnemyKind[] = ['grunt'];
    kinds(list, 3, 45, false);
    expect(list).toEqual(expect.arrayContaining(['egg', 'mite', 'mole', 'shield', 'mortar']));
    const early: EnemyKind[] = [];
    kinds(early, 1, 13, false);
    expect(early).toEqual([]);
    const debut: EnemyKind[] = [];
    kinds(debut, 2, 32, false);
    expect(debut).toEqual(['mortar', 'mole', 'shield']);
  });
});
