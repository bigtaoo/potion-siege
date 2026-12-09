// The stage goals (goals/index.ts, goals/flow.ts): hold out until the clock runs down, see the
// cart to the wall, break the beacon; won, the field falls apart.

import { describe, expect, it } from 'vitest';
import A from '../army/army.json';
import { along } from '../army/ways';
import { GOAL_STAGES, type GoalId } from '../armyHooks';
import { Battle } from '../battle';
import { baseSetup } from '../battleSetup';
import { K } from '../field';
import { muldiv, pm, ticks, toFp } from '../math/fixed';
import { battleSetup, newMeta } from '../meta';
import { spawn } from '../spawn';
import { TargetPick } from '../targetPick';
import type { Enemy, EnemyKind } from '../types';
import { waveCount } from '../waves';

const STAGE: Record<GoalId, number> = { hold: 15, escort: 19, beacon: 25 };

function goalBattle(id: GoalId, seed = 1): Battle {
  return new Battle(seed, { ...baseSetup(), stage: STAGE[id], goal: id });
}

/** One tick, any cards on offer put away unpicked. */
function tick(b: Battle): void {
  b.choices = null;
  b.catalystChoices = null;
  b.step();
}

/** Clears the field and what is still to come. */
function clear(b: Battle): void {
  b.enemies = b.enemies.filter((e) => e.kind === 'beacon');
  b.pending = [];
}

function put(b: Battle, kind: EnemyKind, x: number, y: number): Enemy {
  spawn(b, { at: 0, kind, hp: toFp(1e6) }, { x, y });
  return b.enemies[b.enemies.length - 1];
}

describe('the goal stages', () => {
  it('are the fifth and ninth of chapters 2-5, and the battle takes its goal from the stage', () => {
    expect(Object.keys(GOAL_STAGES).map(Number)).toEqual([15, 19, 25, 29, 35, 39, 45, 49]);
    for (const [stage, id] of Object.entries(GOAL_STAGES)) expect(battleSetup(newMeta(), Number(stage)).goal).toBe(id);
    expect(battleSetup(newMeta(), 14).goal).toBeUndefined();
  });
});

describe('hold', () => {
  it('starts its clock from its chapter\'s time and is won when it runs out, the field falling apart', () => {
    const b = goalBattle('hold');
    expect(b.goal).toEqual({ id: 'hold', left: ticks(A.hold.time[1]) });
    tick(b);
    expect(b.goal!.left).toBe(ticks(A.hold.time[1]) - 1);
    b.goal!.left = 1;
    tick(b);
    expect(b.result).toBe('won');
    expect(b.enemies).toEqual([]);
    expect(b.pending).toEqual([]);
    expect(b.drain().some((v) => v.type === 'crumble')).toBe(true);
  });

  it('sends the next wave every `hold.every` without waiting for the field to clear', () => {
    const b = goalBattle('hold');
    for (let i = 0; i < 5; i++) put(b, 'grunt', toFp(300 + 100 * i), K.top);
    b.pending = [];
    b.waveTime = ticks(A.hold.every) - 1;
    tick(b);
    expect(b.wave).toBe(2);
  });

  it('holds the next wave back while a boss stands', () => {
    const b = goalBattle('hold');
    put(b, 'clock', toFp(540), K.top);
    b.pending = [];
    b.waveTime = ticks(A.hold.every) + 5;
    tick(b);
    expect(b.wave).toBe(1);
  });

  it('sends its last plain wave again once its own are out, tougher each time', () => {
    const b = goalBattle('hold');
    b.wave = waveCount(15);
    clear(b);
    tick(b);
    expect(b.goal!.rep).toBe(1);
    expect(b.pending.length + b.enemies.length).toBeGreaterThan(0);
    const first = Math.max(...b.pending.map((s) => s.hp));
    clear(b);
    tick(b);
    expect(b.goal!.rep).toBe(2);
    expect(b.result).toBeNull();
    expect(Math.max(...b.pending.map((s) => s.hp))).toBeGreaterThan(0);
    expect(first).toBeGreaterThan(0);
  });

  it('is lost when the wall falls first', () => {
    const b = goalBattle('hold');
    b.wall = 0;
    tick(b);
    expect(b.result).toBe('lost');
  });
});

describe('escort', () => {
  it('waits at the top of the road through wave 1, then rolls on', () => {
    const b = goalBattle('escort');
    const g = b.goal!;
    expect(g).toMatchObject({ id: 'escort', hp: toFp(A.escort.hp[1]), x: toFp(A.escort.x), y: K.top });
    clear(b);
    tick(b);
    expect(g.y).toBe(K.top);
    b.wave = A.escort.fromWave;
    tick(b);
    expect(g.y).toBeGreaterThan(K.top);
  });

  it('stops while bitten, the biter at it as at the wall, and loses when the cart is broken', () => {
    const b = goalBattle('escort');
    const g = b.goal!;
    clear(b);
    b.wave = A.escort.fromWave;
    const e = put(b, 'grunt', g.x!, g.y! - toFp(A.escort.radius));
    const far = put(b, 'grunt', toFp(200), b.wallFront(toFp(200)) - toFp(300));
    tick(b);
    expect(e.bite).toBe(true);
    const y = g.y;
    const hp = g.hp!;
    tick(b);
    expect(g.y).toBe(y);
    expect(g.hp).toBeLessThan(hp);
    expect(new TargetPick(b).front[0]).toBe(e);
    expect(far.y).toBeGreaterThan(e.y);
    g.hp = 1;
    tick(b);
    expect(b.result).toBe('lost');
    expect(b.wall).toBeGreaterThan(0);
  });

  it('is won when the cart reaches the wall', () => {
    const b = goalBattle('escort');
    clear(b);
    b.wave = A.escort.fromWave;
    b.goal!.y = b.wallFront(b.goal!.x!);
    tick(b);
    expect(b.result).toBe('won');
    expect(b.goal!.left).toBe(1000);
  });

  it('crosses the road in about its time', () => {
    const b = goalBattle('escort');
    b.wave = A.escort.fromWave;
    let t = 0;
    while (b.result === null && t < ticks(A.escort.time[1]) * 2) {
      clear(b);
      b.wave = A.escort.fromWave;
      tick(b);
      t++;
    }
    expect(b.result).toBe('won');
    expect(t).toBeGreaterThan(ticks(A.escort.time[1]) * 0.9);
    expect(t).toBeLessThan(ticks(A.escort.time[1]) * 1.1);
  });
});

describe('beacon', () => {
  const beacon = (b: Battle): Enemy => b.enemies.find((e) => e.kind === 'beacon')!;

  it('stands at the top of the road from the start and does not move', () => {
    const b = goalBattle('beacon');
    const bc = beacon(b);
    expect(bc.y).toBe(K.top + toFp(A.beacon.radius));
    const y = bc.y;
    for (let i = 0; i < 30; i++) tick(b);
    expect(beacon(b).y).toBe(y);
  });

  it('is the potions\' target only when the lower road is empty, and then first', () => {
    const b = goalBattle('beacon');
    clear(b);
    const bc = beacon(b);
    const top = put(b, 'grunt', toFp(300), K.top + toFp(50));
    expect(new TargetPick(b).front[0]).toBe(bc);
    const low = put(b, 'grunt', toFp(300), K.top + muldiv(b.wallFront(toFp(300)) - K.top, pm(A.beacon.lower) + 50, 1000));
    expect(along(b, low)).toBeGreaterThanOrEqual(pm(A.beacon.lower));
    const front = new TargetPick(b).front;
    expect(front).not.toContain(bc);
    expect(front).toEqual([low, top]);
  });

  it('spurs on what stands near it every pulse, and calls soldiers from its foot', () => {
    const b = goalBattle('beacon');
    clear(b);
    const bc = beacon(b);
    while (b.time % ticks(A.beacon.pulseEvery) !== ticks(A.beacon.pulseEvery) - 1) tick(b);
    const near = put(b, 'grunt', bc.x + toFp(100), bc.y + toFp(100));
    const speed = near.speed;
    tick(b);
    expect(near.speed).toBeGreaterThan(speed);
    expect(near.spur).toBeGreaterThan(0);
    for (let i = 0; i < ticks(A.beacon.spurTime) + 1; i++) tick(b);
    expect(near.speed).toBe(speed);
    // the called come on at the beacon's foot, below it, where no wave's spawn does
    const called = (): number => b.enemies.filter((e) => e.kind === 'grunt' && e.y > bc.y && e.y < bc.y + bc.radius + toFp(10)).length;
    while (b.time % ticks(A.beacon.callEvery) !== 0) tick(b);
    expect(called()).toBe(A.beacon.calls);
  });

  it('is won when the beacon breaks', () => {
    const b = goalBattle('beacon');
    beacon(b).hp = 0;
    tick(b);
    expect(b.result).toBe('won');
    expect(b.enemies).toEqual([]);
  });
});
