import { describe, expect, it } from 'vitest';
import { ARMY_KINDS, BALANCE, ENEMY_KINDS, type Enemy } from '../sim/types';
import { TICK_RATE, ticks } from '../sim/math/fixed';
import { anvilSpring, BASH_EVERY, BASH_IMPACT, bash, bashPhase, flyerBeat, standPhase, stepPhase, strideRate, walk, winderJolt } from './enemyGait';

const enemy = (over: Partial<Enemy>): Enemy => ({ id: 0, kind: 'grunt', x: 0, y: 0, ...over }) as Enemy;

describe('enemyGait', () => {
  it('stands a walker at the wall with both feet down, and leaves one on its way alone', () => {
    const e = enemy({ id: 1, y: 123 });
    expect(standPhase(e)).toBe(stepPhase(e));
    const s = standPhase({ ...e, atWall: true });
    expect(Math.sin(s)).toBeCloseTo(0, 9);
    expect(Math.abs(s - stepPhase(e))).toBeLessThanOrEqual(Math.PI / 2);
  });

  it('steps quicker kinds faster a second but longer a step', () => {
    const perSecond = (k: 'grunt' | 'runner' | 'brute') => strideRate(k) * BALANCE.enemies[k].speed;
    expect(perSecond('grunt')).toBeCloseTo(9);
    expect(perSecond('runner')).toBeGreaterThan(perSecond('grunt'));
    expect(perSecond('brute')).toBeLessThan(perSecond('grunt'));
    expect(strideRate('runner')).toBeLessThan(strideRate('grunt'));
  });

  it('takes its step from how far down the field it is, out of step by id', () => {
    expect(stepPhase(enemy({ y: 100 }))).toBeCloseTo(100 * strideRate('grunt'));
    expect(stepPhase(enemy({ y: 100, id: 2 }))).toBeCloseTo(100 * strideRate('grunt') + 3.4);
  });

  it('gives each walker its own gait, the grunt the waddle', () => {
    const s = 0.8;
    const kinds = ['grunt', 'runner', 'brute', 'boss', 'clock', 'tripod'] as const;
    const steps = kinds.map((k) => JSON.stringify(walk(k, s)));
    expect(new Set(steps).size).toBe(kinds.length);
    expect(walk('winder', s)).toEqual(walk('grunt', s));
    expect(walk('grunt', 0)).toEqual({ up: 0, rot: 0.07, sx: 1, sy: 0.96 });
    expect(walk('boss', 1).rot).toBe(0);
  });

  it('beats each kind on the wall at its pace, wrapping round', () => {
    // the army of chapters 2-5 brings its own with its chunk (view/army/army.test.ts)
    for (const k of ENEMY_KINDS.filter((k) => !(ARMY_KINDS as readonly string[]).includes(k))) expect(BASH_EVERY[k], k).toBeGreaterThan(0);
    const e = enemy({});
    expect(bashPhase(e, 0)).toBe(0);
    expect(bashPhase(e, BASH_EVERY.grunt * 0.25)).toBeCloseTo(0.25);
    expect(bashPhase(e, BASH_EVERY.grunt * 3.25)).toBeCloseTo(0.25);
    expect(bashPhase(enemy({ id: 1 }), 0)).toBeCloseTo(0.37);
  });

  it('rears back, lunges into the wall at the impact and settles, without a jump between parts', () => {
    expect(bash(0)).toEqual({ fwd: -0, up: 0, sy: 1 });
    const eps = 1e-9;
    for (const c of [0.55, BASH_IMPACT]) {
      const a = bash(c - eps);
      const b = bash(c);
      expect(b.fwd).toBeCloseTo(a.fwd, 5);
      expect(b.up).toBeCloseTo(a.up, 5);
      expect(b.sy).toBeCloseTo(a.sy, 5);
    }
    expect(bash(BASH_IMPACT).fwd).toBe(18);
    expect(bash(0.55).fwd).toBeCloseTo(-10);
    expect(bash(1 - eps).fwd).toBeCloseTo(0, 5);
    expect(bash(1 - eps).sy).toBeCloseTo(1, 5);
  });

  it('beats a flyer on the clock, each out of step with the next', () => {
    expect(flyerBeat(enemy({ kind: 'flyer', y: 300 }), 0.5)).toBe(flyerBeat(enemy({ kind: 'flyer', y: 0 }), 0.5));
    expect(flyerBeat(enemy({ kind: 'flyer' }), 1) - flyerBeat(enemy({ kind: 'flyer' }), 0)).toBeCloseTo(14);
    expect(flyerBeat(enemy({ kind: 'flyer', id: 1 }), 0)).toBeCloseTo(1.7);
  });

  it('jolts a winder over the last 0.3 s before it winds the others back', () => {
    const at = (s: number) => winderJolt(enemy({ kind: 'winder', windTime: s * TICK_RATE }));
    const every = BALANCE.winder.every;
    expect(winderJolt(enemy({ kind: 'winder' }))).toBe(0);
    expect(at(every - 1)).toBe(0);
    expect(at(every - 0.15)).toBeCloseTo(0.5);
    expect(at(every)).toBeCloseTo(1);
  });

  it('springs an anvil on the field: a crouch in its last ticks before a leap, then up in an arc', () => {
    const flight = ticks(BALANCE.bosses.anvil.leapTime);
    const anvil = (over: Partial<Enemy>) => anvilSpring(enemy({ kind: 'anvil', ...over }));
    expect(anvil({})).toEqual({ crouch: 0, air: 0, leap: true });
    expect(anvil({ hopTime: 4, leapTime: 0 }).crouch).toBeCloseTo(0.5);
    expect(anvil({ hopTime: 4, leapTime: flight / 2 })).toEqual({ crouch: 0, air: 1, leap: true });
  });

  it('springs an anvil at the wall: a crouch before each slam and a bound up after it', () => {
    const every = ticks(BALANCE.bosses.anvil.slamEvery);
    const anvil = (hopTime?: number) => anvilSpring(enemy({ kind: 'anvil', atWall: true, hopTime }));
    expect(anvil()).toEqual({ crouch: 0, air: 0, leap: false });
    expect(anvil(5).crouch).toBeCloseTo(0.5);
    expect(anvil(every - 4).air).toBeCloseTo(1);
    expect(anvil(every - 8).air).toBe(0);
  });
});
