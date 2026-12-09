// The new army's ways (ways.ts): the mole's dive and daze, the mortar's stand and shells, the
// tortoise's shield, and the brass egg cracking into mites.

import { describe, expect, it } from 'vitest';
import { Battle } from '../battle';
import { stepEnemies } from '../enemyTick';
import { K } from '../field';
import { FP, muldiv, pm, ticks, times, toFp } from '../math/fixed';
import { spawn } from '../spawn';
import { targets, within } from '../targets';
import { BALANCE, type Enemy, type EnemyKind } from '../types';
import A from './army.json';
import { along, died, plate, wayTick } from './ways';

const E = BALANCE.enemies;

function field(): Battle {
  const b = new Battle(1);
  b.enemies = [];
  b.pending = [];
  return b;
}

/** A `kind` at permille `at` down the road at x 540. */
function put(b: Battle, kind: EnemyKind, at: number, hp = 100): Enemy {
  const x = toFp(540);
  const y = K.top + muldiv(b.wallFront(x) - K.top, at, 1000);
  spawn(b, { at: 0, kind, hp: toFp(hp) }, { x, y });
  b.events = [];
  return b.enemies[b.enemies.length - 1];
}

describe('the drill mole', () => {
  it('walks the surface to its dive line, then digs under where nothing finds it', () => {
    const b = field();
    const e = put(b, 'mole', pm(A.mole.dive) - 20);
    stepEnemies(b);
    expect(e.under).toBeFalsy();
    while (along(b, e) < pm(A.mole.dive)) stepEnemies(b);
    stepEnemies(b);
    expect(e.under).toBe(true);
    expect(b.events).toContainEqual(expect.objectContaining({ type: 'dig', down: true }));
    expect(targets(b)).toEqual([]);
    expect(within(e, e.x, e.y, toFp(1000))).toBe(false);
  });

  it('comes up at the surface line dazed, stands for its daze, then walks on and digs no more', () => {
    const b = field();
    const e = put(b, 'mole', pm(A.mole.dive) + 1);
    stepEnemies(b);
    const y0 = e.y;
    stepEnemies(b);
    expect(e.y - y0).toBe(muldiv(e.speed, A.mole.underSpeed, E.mole.speed));
    while (e.under) stepEnemies(b);
    expect(along(b, e)).toBeGreaterThanOrEqual(pm(A.mole.surface));
    expect(b.events).toContainEqual(expect.objectContaining({ type: 'dig', down: false }));
    const y = e.y;
    for (let i = 0; i < ticks(A.mole.stun); i++) stepEnemies(b);
    expect(e.y).toBe(y);
    stepEnemies(b);
    expect(e.y).toBeGreaterThan(y);
    expect(e.step).toBe(3);
    expect(e.under).toBe(false);
  });

  it('cannot dig the frozen ground when slowed at its dive line', () => {
    const b = field();
    const e = put(b, 'mole', pm(A.mole.dive) + 1);
    e.slowTime = 10;
    stepEnemies(b);
    expect(e.under).toBeFalsy();
    expect(e.step).toBe(3);
    for (let i = 0; i < 60; i++) stepEnemies(b);
    expect(e.under).toBeFalsy();
  });
});

describe('the stilt mortar', () => {
  it('sets up on its stand and shells the wall from afar, each shell landing after its flight', () => {
    const b = field();
    const e = put(b, 'mortar', pm(A.mortar.stand) + 1);
    const wall = b.wall;
    stepEnemies(b);
    expect(e.step).toBe(1);
    const y = e.y;
    for (let i = 0; i < ticks(A.mortar.setup); i++) stepEnemies(b);
    expect(e.step).toBe(2);
    expect(e.y).toBe(y);
    for (let i = 0; i < ticks(A.mortar.every) - ticks(A.mortar.flight); i++) stepEnemies(b);
    expect(b.events.filter((v) => v.type === 'shell')).toHaveLength(1);
    expect(b.wall).toBe(wall);
    for (let i = 0; i < ticks(A.mortar.flight); i++) stepEnemies(b);
    expect(b.wall).toBe(wall - times(toFp(A.mortar.blast), e.heft));
    expect(b.events).toContainEqual(expect.objectContaining({ type: 'blast' }));
  });

  it('walks back to its stand when blown off it before its shell is away', () => {
    const b = field();
    const e = put(b, 'mortar', pm(A.mortar.stand) + 1);
    for (let i = 0; i <= ticks(A.mortar.setup); i++) stepEnemies(b);
    expect(e.step).toBe(2);
    e.y = K.top + muldiv(b.wallFront(e.x) - K.top, pm(A.mortar.stand - A.mortar.slack) - 50, 1000);
    stepEnemies(b);
    expect(e.step).toBe(0);
    while (e.step === 0) stepEnemies(b);
    expect(along(b, e)).toBeGreaterThanOrEqual(pm(A.mortar.stand));
  });

  it('never bites the wall', () => {
    expect(E.mortar.wallDps).toBe(0);
  });
});

describe('the shield tortoise', () => {
  it('carries a shield of its own hit points times `plate`', () => {
    const b = field();
    const e = put(b, 'shield', 100, 100);
    expect(e.plate).toBe(times(toFp(100), pm(A.shield.plate)));
    expect(e.plateMax).toBe(e.plate);
  });

  it('takes a plain hit on the shield, lets poison, lightning and light and the burns round it', () => {
    const b = field();
    const e = put(b, 'shield', 100, 100);
    const p = e.plate!;
    expect(plate(b, e, toFp(10), 'fire', false)).toBe(0);
    expect(e.plate).toBe(p - toFp(10));
    for (const by of A.shield.bypass) expect(plate(b, e, toFp(10), by as 'poison', false)).toBe(toFp(10));
    expect(plate(b, e, toFp(10), 'fire', true)).toBe(toFp(10));
    expect(e.plate).toBe(p - toFp(10));
  });

  it('cracks faster under frost and the acid pool', () => {
    const b = field();
    const e = put(b, 'shield', 100, 100);
    const p = e.plate!;
    plate(b, e, toFp(1), 'ice', false);
    expect(e.plate).toBe(p - toFp(A.shield.ice));
    plate(b, e, toFp(1), undefined, true);
    expect(e.plate).toBe(p - toFp(A.shield.ice) - toFp(A.shield.acid));
  });

  it('lets the rest of the breaking hit through and runs faster bare', () => {
    const b = field();
    const e = put(b, 'shield', 100, 100);
    const speed = e.speed;
    e.plate = toFp(4);
    expect(plate(b, e, toFp(10), 'fire', false)).toBe(toFp(6));
    expect(e.plate).toBe(0);
    expect(e.speed).toBe(muldiv(speed, A.shield.bare, E.shield.speed));
    expect(b.events).toContainEqual(expect.objectContaining({ type: 'plate' }));
  });

  it('credits the potion with what its hit took off the shield', () => {
    const b = field();
    const e = put(b, 'shield', 100, 100);
    e.plate = toFp(4);
    const dealt = b.dealt.fire;
    plate(b, e, toFp(10), 'fire', false);
    expect(b.dealt.fire - dealt).toBe(toFp(4));
  });
});

describe('the brass egg', () => {
  it('cracks into its mites side by side where it broke, each as tough as a mite is to the egg', () => {
    const b = field();
    const e = put(b, 'egg', 500, 130);
    died(b, e);
    expect(b.hatch).toHaveLength(A.egg.mites);
    const xs = b.hatch.map((h) => h.x);
    expect(xs[1] - xs[0]).toBe(toFp(A.egg.spread));
    expect(xs[0] + xs[xs.length - 1]).toBe(2 * e.x);
    for (const h of b.hatch) {
      expect(h.s.kind).toBe('mite');
      expect(h.y).toBe(e.y);
      expect(h.s.hp).toBe(muldiv(e.maxHp, pm(E.mite.hp), pm(E.egg.hp)));
      expect(h.s.heft).toBe(times(e.heft, A.egg.heft));
    }
    expect(b.events).toContainEqual(expect.objectContaining({ type: 'split', x: e.x / FP }));
    stepEnemies(b);
    expect(b.enemies.filter((m) => m.kind === 'mite')).toHaveLength(A.egg.mites);
  });

  it('leaves nothing behind for the others of the army', () => {
    const b = field();
    for (const kind of ['mole', 'shield', 'mortar'] as const) died(b, put(b, kind, 500));
    expect(b.hatch).toHaveLength(0);
  });
});

describe('the ways of the rest', () => {
  it('lets the old kinds and the mites march as ever', () => {
    const b = field();
    for (const kind of ['grunt', 'mite', 'shield'] as const) expect(wayTick(b, put(b, kind, 500))).toBe(false);
  });
});
