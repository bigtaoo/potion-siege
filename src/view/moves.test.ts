// The short moves a potion makes now and then: each starts and ends at rest, and each does what
// it says.

import { describe, expect, it } from 'vitest';
import { damp, restStep, type Step, step } from './moves';
import type { Move } from './temper';

const MOVES: Move[] = ['hops', 'shiver', 'stomp', 'rock', 'twitch', 'twirl', 'slink', 'puff', 'yawn', 'snicker', 'waggle'];

/** How far `s` is from rest, all told. */
function off(s: Step): number {
  return Math.abs(s.lift) + Math.abs(s.rot) + Math.abs(s.sq) + Math.abs(s.flip - 1) + Math.abs(s.grow) + Math.abs(s.gx) + Math.abs(s.gy) + Math.abs(s.mouth) + Math.abs(s.lid) + Math.abs(s.wink) + Math.abs(s.neck);
}

describe('step', () => {
  it('starts and ends every move at rest, and moves in between', () => {
    for (const move of MOVES) {
      for (const f of [0, 1]) expect(off(step(move, f, 1, restStep()))).toBeLessThan(1e-6);
      expect(off(step(move, 0.37, 1, restStep()))).toBeGreaterThan(0.01);
    }
  });

  it('clears whatever the last move left', () => {
    const s = step('puff', 0.5, 1, restStep());
    expect(s.wink).toBe(1);
    step('rock', 0.25, 1, s);
    expect([s.wink, s.grow, s.gy]).toEqual([0, 0, 0]);
  });

  it('hops twice, up between and squashed where they touch down', () => {
    expect(step('hops', 0.25, 0.1, restStep()).lift).toBeCloseTo(0.1);
    expect(step('hops', 0.75, 0.1, restStep()).lift).toBeCloseTo(0.1);
    const down = step('hops', 0.5, 0.1, restStep());
    expect(down.lift).toBeCloseTo(0);
    expect(down.sq).toBeGreaterThan(0);
  });

  it('stomps: rises looking up, slams down, squashes flat and nods', () => {
    const up = step('stomp', 0.5, 0.05, restStep());
    expect(up.lift).toBeGreaterThan(0.04);
    expect(up.gy).toBeLessThan(0);
    const landed = step('stomp', 0.7, 0.05, restStep());
    expect(landed.lift).toBe(0);
    expect(landed.sq).toBeGreaterThan(0);
    expect(landed.gy).toBeGreaterThan(0.5);
  });

  it('shivers and rocks without leaving the ground', () => {
    const shiver = step('shiver', 0.53, 1, restStep());
    const rock = step('rock', 0.25, 1, restStep());
    expect(shiver.lift + rock.lift).toBe(0);
    expect(Math.abs(shiver.rot)).toBeGreaterThan(0);
    expect(rock.rot).toBeCloseTo(0.08);
  });

  it('twitches from side to side, its eyes snapping with it', () => {
    const sides = new Set<number>();
    for (let f = 0.05; f < 1; f += 0.1) {
      const s = step('twitch', f, 1, restStep());
      if (Math.abs(s.rot) > 0.01) sides.add(Math.sign(s.rot));
      expect(Math.sign(s.gx)).toBe(Math.sign(s.rot));
    }
    expect(sides).toEqual(new Set([-1, 1]));
  });

  it('twirls about, its back to us half way, off the ground', () => {
    const half = step('twirl', 0.5, 0.05, restStep());
    expect(half.flip).toBeCloseTo(-1);
    expect(half.lift).toBeCloseTo(0.05);
    expect(Math.abs(step('twirl', 0.33, 0.05, restStep()).flip)).toBeLessThan(0.6);
    for (let f = 0; f <= 1; f += 0.01) expect(Math.abs(step('twirl', f, 0.05, restStep()).flip)).toBeGreaterThan(0.15);
  });

  it('slinks low with its lids down, and snickers with its eyes squeezed and its mouth open', () => {
    const slink = step('slink', 0.5, 1, restStep());
    expect(slink.sq).toBeCloseTo(0.1);
    expect(slink.lid).toBeCloseTo(0.4);
    expect(step('slink', 0.25, 1, restStep()).gx).toBeCloseTo(1);
    const snicker = step('snicker', 0.5, 1, restStep());
    expect(snicker.lid).toBeCloseTo(0.75);
    expect(snicker.mouth).toBeCloseTo(0.25);
  });

  it('puffs its chest, chin up, winking its right eye at the top of it', () => {
    const top = step('puff', 0.5, 1, restStep());
    expect(top.grow).toBeCloseTo(0.06);
    expect(top.gy).toBeLessThan(0);
    expect(top.wink).toBe(1);
    expect(step('puff', 0.2, 1, restStep()).wink).toBe(0);
  });

  it('yawns: eyes shut, mouth wide, stretched tall', () => {
    const s = step('yawn', 0.5, 1, restStep());
    expect(s.lid).toBe(1);
    expect(s.mouth).toBeCloseTo(1.4);
    expect(s.sq).toBeLessThan(0);
  });

  it('waggles its neck and hardly turns its body', () => {
    const s = step('waggle', 0.45, 1, restStep());
    expect(Math.abs(s.neck)).toBeGreaterThan(0.1);
    expect(Math.abs(s.rot)).toBeLessThan(0.02);
  });
});

describe('damp', () => {
  it('scales a move down towards rest, losing its wink below half', () => {
    const s = damp(step('puff', 0.5, 1, restStep()), 0.5);
    expect(s.grow).toBeCloseTo(0.03);
    expect(s.wink).toBe(1);
    expect(off(damp(step('twirl', 0.5, 1, restStep()), 0))).toBe(0);
    expect(damp(step('puff', 0.5, 1, restStep()), 0.4).wink).toBe(0);
  });

  it('keeps a damped twirl from vanishing edge on, however far it is stilled', () => {
    for (let k = 0.05; k < 1; k += 0.05) {
      for (const f of [0.3, 0.5, 0.7]) expect(Math.abs(damp(step('twirl', f, 1, restStep()), k).flip)).toBeGreaterThan(0.15);
    }
    expect(damp(step('twirl', 0.5, 1, restStep()), 0).flip).toBe(1);
  });
});
