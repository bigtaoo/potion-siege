// S18 batch 1's cards and talents in the sim (sim/kinds2/hits.ts): the surge and the far, long and
// dragging waves, the ebb that mends the wall; the boulder, the shatter, the tremor, the fault, the
// guard and the aftershock; the split, the reap, the night and the long hex.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { battleSetup } from '../battleSetup';
import { RESIST } from '../enemies';
import { FP, ticks, toFp } from '../math/fixed';
import { newMeta } from '../metaSchema';
import { enemy, still } from '../stillField';
import type { TalentPicks } from '../talents';
import { TargetPick } from '../targetPick';
import type { Enemy, Hero, HeroKind, Projectile } from '../types';
import { fire, hit } from './hits';
import { N } from './state';

const H = N.heroes;
const C = N.cards;
const T = N.talents;
const lost = (e: Enemy) => (e.maxHp - e.hp) / FP;

const gruntResist = RESIST.grunt;
beforeAll(() => {
  RESIST.grunt = {};
});
afterAll(() => {
  RESIST.grunt = gruntResist;
});

/** A field whose lineup took `talents`. */
const field = (talents: TalentPicks = {}) => still({ ...battleSetup(newMeta()), talents });

function throwAt(kind: HeroKind, on: Enemy, damage: number, k2?: number): Projectile {
  return { id: 1, kind, star: 1, x: on.x, y: on.y, px: on.x, py: on.y, targetId: on.id, tx: on.x, ty: on.y, damage: toFp(damage), ...(k2 ? { k2 } : {}) };
}

const hero = (kind: HeroKind): Hero => ({ id: 1, kind, star: 1, slot: 0, cooldown: 0 });

/** Throws of `h` until the `n`th; the projectiles that `n`th throw left. */
function throwsUntil(b: ReturnType<typeof still>, h: Hero, n: number) {
  for (let i = 1; i <= n; i++) {
    b.projectiles = [];
    fire(b, h, b.enemies[0], new TargetPick(b));
  }
  return b.projectiles;
}

describe('tide cards and talents', () => {
  it('makes every surgeEvery-th wave a surge, and a surge reaches further', () => {
    const b = field();
    b.skills.tideSurge = 1;
    enemy(b, 500, 400);
    expect(throwsUntil(b, hero('tide'), C.surgeEvery - 1)[0].k2).toBeUndefined();
    expect(throwsUntil(b, hero('tide'), 1)[0].k2).toBe(1);

    const e = enemy(b, 500, 400);
    const edge = enemy(b, 500 + H.tide.radius + 40, 400);
    hit(b, throwAt('tide', e, 100), e);
    expect(lost(edge)).toBe(0);
    hit(b, throwAt('tide', e, 100, 1), e);
    expect(lost(edge)).toBeGreaterThan(0);
  });

  it('reaches further with the far wave and soaks longer with the long soak', () => {
    const far = field({ tide: [0, -1] });
    const e = enemy(far, 500, 400);
    const edge = enemy(far, 500 + H.tide.radius + 40, 400);
    hit(far, throwAt('tide', e, 100), e);
    expect(lost(edge)).toBeGreaterThan(0);

    const long = field({ tide: [1, -1] });
    const w = enemy(long, 500, 400);
    hit(long, throwAt('tide', w, 1), w);
    expect(w.k2!.soak).toBe(ticks(H.tide.soakTime + T.longSoak));
  });

  it('drags back one already soaked with the undertow, never a boss', () => {
    const b = field({ tide: [-1, 1] });
    const e = enemy(b, 500, 400);
    const boss = enemy(b, 520, 400);
    boss.kind = 'boss';
    hit(b, throwAt('tide', e, 1), e);
    const [y, bossY] = [e.y, boss.y];
    hit(b, throwAt('tide', e, 1), e);
    expect(e.y).toBe(y - toFp(T.undertow));
    expect(boss.y).toBe(bossY);
  });

  it('mends the wall off a wave that catches ebbMin or more, with the ebb', () => {
    const b = field({ tide: [-1, 0] });
    b.wall = b.wallMax / 2;
    const first = enemy(b, 500, 400);
    for (let i = 1; i < T.ebbMin - 1; i++) enemy(b, 500 + i, 400);
    hit(b, throwAt('tide', first, 1), first);
    expect(b.wall).toBe(b.wallMax / 2);
    enemy(b, 505, 400);
    hit(b, throwAt('tide', first, 1), first);
    expect(b.wall).toBeGreaterThan(b.wallMax / 2);
  });
});

describe('stone cards and talents', () => {
  it('rolls a boulder every boulderEvery-th throw down a lane, however far along the road', () => {
    const b = field({ stone: [-1, 1] });
    enemy(b, 500, 400);
    expect(throwsUntil(b, hero('stone'), T.boulderEvery - 1)[0].k2).toBeUndefined();
    expect(throwsUntil(b, hero('stone'), 1)[0].k2).toBe(2);

    const e = b.enemies[0];
    const down = enemy(b, 500, 400 - 3 * H.stone.radius);
    const aside = enemy(b, 500 + T.boulderLane + 60, 400);
    hit(b, throwAt('stone', e, 10, 2), e);
    expect(lost(down)).toBe(10);
    expect(lost(aside)).toBe(0);
    expect(b.events[b.events.length - 1]).toMatchObject({ type: 'hit', kind: 'stone', radius: -T.boulderLane });
  });

  it('shatters: plates down to one before the hit, an elite takes more', () => {
    const b = field();
    b.skills.stoneShatter = 1;
    const e = enemy(b, 500, 400);
    e.plate = 3;
    hit(b, throwAt('stone', e, 10), e);
    expect(e.plate).toBeLessThanOrEqual(1);

    const elite = enemy(b, 900, 400);
    elite.elite = true;
    hit(b, throwAt('stone', elite, 10), elite);
    expect(lost(elite)).toBeCloseTo(10 * (1 + C.shatterElite), 3);
  });

  it('dazes a boss only with the tremor card, and then only every few seconds', () => {
    const b = field();
    const boss = enemy(b, 500, 400);
    boss.kind = 'boss';
    hit(b, throwAt('stone', boss, 1), boss);
    expect(boss.k2!.stun).toBe(0);
    b.skills.stoneTremor = 1;
    hit(b, throwAt('stone', boss, 1), boss);
    expect(boss.k2!.stun).toBe(ticks(C.tremorStun));
    expect(boss.k2!.tremor).toBe(ticks(C.tremorEvery));
    boss.k2!.stun = 0;
    hit(b, throwAt('stone', boss, 1), boss);
    expect(boss.k2!.stun).toBe(0);
  });

  it('stuns longer with the fault, mends the wall off one at it with the guard', () => {
    const fault = field({ stone: [1, -1] });
    const e = enemy(fault, 500, 400);
    hit(fault, throwAt('stone', e, 1), e);
    expect(e.k2!.stun).toBe(ticks(H.stone.stun + T.fault));

    const guard = field({ stone: [-1, 0] });
    guard.wall = guard.wallMax / 2;
    const at = enemy(guard, 500, 400);
    at.atWall = true;
    hit(guard, throwAt('stone', at, 1), at);
    expect(guard.wall).toBeGreaterThan(guard.wallMax / 2);
  });

  it('quakes again later with the aftershock, and wastes a throw that finds no one', () => {
    const b = field({ stone: [0, -1] });
    const e = enemy(b, 500, 400);
    const p = throwAt('stone', e, 50);
    e.hp = 0;
    hit(b, p, null);
    expect(b.wasted.stone).toBe(toFp(50));
    expect(b.k2!.later).toHaveLength(1);
    expect(b.k2!.later[0].damage).toBe(Math.round(toFp(50) * T.aftershockPower));
  });
});

describe('umbra cards and talents', () => {
  it('hexes three with the split every splitEvery-th throw, never a boss', () => {
    const b = field({ umbra: [-1, 1] });
    enemy(b, 500, 400);
    enemy(b, 520, 400).kind = 'boss';
    enemy(b, 540, 400);
    enemy(b, 560, 400);
    expect(throwsUntil(b, hero('umbra'), T.splitEvery - 1)).toHaveLength(1);
    const shots = throwsUntil(b, hero('umbra'), 1);
    expect(shots).toHaveLength(T.splitTargets);
    expect(shots.map((s) => s.targetId)).not.toContain(b.enemies[1].id);
  });

  it('finishes off more with the reap and the reap card, and hexes longer with the long hex', () => {
    const line = H.umbra.execute + T.reap + C.reapPlus;
    const b = field({ umbra: [0, 1, 0] });
    b.skills.umbraReap = 1;
    const e = enemy(b, 500, 400);
    e.hp = Math.floor(e.maxHp * (line - 0.005)) + toFp(1);
    hit(b, throwAt('umbra', e, 1), e);
    expect(e.hp).toBe(0);

    const long = enemy(b, 700, 400);
    hit(b, throwAt('umbra', long, 1), long);
    expect(long.k2!.hexTime).toBe(ticks(H.umbra.hexTime + T.longHex));
  });

  it('charges the commander off a finished one with the night talent, and hexes those around with the night card', () => {
    const b = field({ umbra: [-1, 0] });
    b.skills.umbraNight = 1;
    const weak = enemy(b, 500, 400);
    weak.hp = toFp(2);
    const near = enemy(b, 500 + C.night - 40, 400);
    const far = enemy(b, 500 + C.night + 80, 400);
    b.charge = 0;
    hit(b, throwAt('umbra', weak, 1), weak);
    expect(weak.hp).toBe(0);
    expect(b.charge).toBe(T.nightCharge);
    expect(near.k2!.hex).toBeGreaterThan(0);
    expect(far.k2).toBeUndefined();
  });
});
