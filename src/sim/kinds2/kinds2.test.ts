// S18's potions in the sim (sim/kinds2): tide's wave and soak, stone's quake and stun, umbra's hex
// and finishing blow, their reactions, the ground they leave, and a battle with all three that
// plays the same twice.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Battle } from '../battle';
import { RESIST } from '../enemies';
import { battleSetup, newMeta } from '../meta';
import { FP, ticks, toFp } from '../math/fixed';
import { react } from '../reactions';
import { enemy, still } from '../stillField';
import type { Enemy, HeroKind, Projectile } from '../types';
import { step, tick } from './ground';
import { hit } from './hits';
import { hexCap, N } from './state';

const H = N.heroes;
const X = N.reactions;
const lost = (e: Enemy) => (e.maxHp - e.hp) / FP;

const gruntResist = RESIST.grunt;
beforeAll(() => {
  RESIST.grunt = {};
});
afterAll(() => {
  RESIST.grunt = gruntResist;
});

/** A throw of `kind` landing on `on` for `damage`. */
function throwAt(kind: HeroKind, on: Enemy, damage: number, k2?: number): Projectile {
  return { id: 1, kind, star: 1, x: on.x, y: on.y, px: on.x, py: on.y, targetId: on.id, tx: on.x, ty: on.y, damage: toFp(damage), ...(k2 ? { k2 } : {}) };
}

describe('tide', () => {
  it('hits the target whole and all around it a share, and soaks every one of them', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const near = enemy(b, 500 + H.tide.radius - 10, 400);
    const far = enemy(b, 500 + H.tide.radius + 60, 400);
    hit(b, throwAt('tide', e, 100), e);
    expect(lost(e)).toBe(100);
    expect(lost(near)).toBeCloseTo(100 * H.tide.splash, 0);
    expect(lost(far)).toBe(0);
    for (const o of [e, near]) {
      expect(o.k2!.soak).toBe(ticks(H.tide.soakTime));
      expect(o.slowTime).toBeGreaterThan(0);
    }
    expect(far.k2).toBeUndefined();
  });

  it('counts a wave that catches nobody as wasted', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const p = throwAt('tide', e, 50);
    e.hp = 0;
    hit(b, p, null);
    expect(b.wasted.tide).toBe(toFp(50));
  });
});

describe('stone', () => {
  it('quakes all around for the whole hit, stuns, and leaves the earth', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const near = enemy(b, 500 + H.stone.radius - 10, 400);
    hit(b, throwAt('stone', e, 80), e);
    expect(lost(e)).toBe(80);
    expect(lost(near)).toBe(80);
    expect(near.k2!.stun).toBe(ticks(H.stone.stun));
    expect(near.k2!.earth).toBe(ticks(H.stone.earthTime));
  });

  it('stuns an elite less and a boss not at all', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    e.elite = true;
    const boss = enemy(b, 520, 400);
    boss.kind = 'boss';
    hit(b, throwAt('stone', e, 10), e);
    expect(e.k2!.stun).toBe(ticks(H.stone.eliteStun));
    expect(boss.k2!.stun).toBe(0);
  });

  it('throws a mole underground up', () => {
    const b = still();
    const m = enemy(b, 500, 400);
    m.under = true;
    hit(b, throwAt('stone', m, 10), m);
    expect(m.under).toBe(false);
    expect(b.events.some((v) => v.type === 'dig')).toBe(true);
  });

  it('keeps a stunned one standing until the stun wears off', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    hit(b, throwAt('stone', e, 10), e);
    let stood = 0;
    while (tick(b, e)) stood++;
    expect(stood).toBe(ticks(H.stone.stun));
  });
});

describe('umbra', () => {
  it('hexes one: more damage taken, up to the rust\'s ceiling', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    hit(b, throwAt('umbra', e, 10), e);
    expect(e.k2!.hex).toBe(Math.min(hexCap(b), Math.round(H.umbra.hex * 1000)));
    expect(e.k2!.hexTime).toBe(ticks(H.umbra.hexTime));
  });

  it('finishes off a weak one, not an elite', () => {
    const b = still();
    const weak = enemy(b, 500, 400, 100);
    weak.hp = toFp(15);
    hit(b, throwAt('umbra', weak, 10), weak);
    expect(weak.hp).toBe(0);
    expect(b.events.some((v) => v.type === 'reap')).toBe(true);
    const elite = enemy(b, 700, 400, 100);
    elite.elite = true;
    elite.hp = toFp(15);
    hit(b, throwAt('umbra', elite, 10), elite);
    expect(elite.hp).toBeGreaterThan(0);
  });

  it('wastes a hex whose target is gone', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    hit(b, throwAt('umbra', e, 10), null);
    expect(b.wasted.umbra).toBe(toFp(10));
  });
});

describe('their reactions', () => {
  it('sets off mud with stone on a soaked one: a pool that slows', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    hit(b, throwAt('tide', e, 1), e);
    react(b, e, 'stone', toFp(10));
    expect(b.k2!.pools).toMatchObject([{ kind: 'mud', radius: toFp(X.mud.radius) }]);
    expect(b.reactions.mud).toBe(1);
    expect(e.k2!.soak).toBe(0); // the water used up
    const walker = enemy(b, 520, 400);
    step(b);
    expect(walker.slowTime).toBeGreaterThan(0);
  });

  it('sets off magma with stone on a scorched one: a pool that burns, then dries up', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    e.scorchTime = ticks(2);
    react(b, e, 'stone', toFp(100));
    expect(b.reactions.magma).toBe(1);
    const hp = e.hp;
    step(b);
    expect(e.hp).toBeLessThan(hp);
    for (let t = 0; t < ticks(X.magma.time); t++) step(b);
    expect(b.k2!.pools).toEqual([]);
  });

  it('sets off conduct with lightning on a soaked one: every soaked one around is hit', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const wet = enemy(b, 600, 400);
    const dry = enemy(b, 640, 400);
    hit(b, throwAt('tide', e, 1), e);
    dry.k2 = undefined;
    const before = [wet.hp, dry.hp];
    react(b, e, 'lightning', toFp(100));
    expect(b.reactions.conduct).toBe(1);
    expect(wet.hp).toBeLessThan(before[0]);
    expect(dry.hp).toBe(before[1]);
  });

  it('sets off an eclipse with umbra on a glaring one: all around blinded and standing', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const near = enemy(b, 560, 400);
    e.glareTime = ticks(2);
    react(b, e, 'umbra', toFp(10));
    expect(b.reactions.eclipse).toBe(1);
    expect(near.k2!.blind).toBe(ticks(X.eclipse.blind));
    expect(near.k2!.stun).toBe(ticks(X.eclipse.blind));
  });

  it('holds one reaction an enemy each cooldown', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    hit(b, throwAt('tide', e, 1), e);
    react(b, e, 'stone', toFp(10));
    hit(b, throwAt('tide', e, 1), e);
    react(b, e, 'stone', toFp(10));
    expect(b.reactions.mud).toBe(1);
  });
});

describe('a battle with all three', () => {
  it('plays the same twice, and each of them deals damage', () => {
    const play = () => {
      const m = newMeta();
      m.unlocked = ['tide', 'stone', 'umbra'];
      const b = new Battle(4, { ...battleSetup(m), lineup: ['fire', 'tide', 'stone', 'umbra'] }); // a seed that summons all three
      for (let t = 0; t < 30 * 240 && b.result === null; t++) {
        if (b.choices) b.choose(b.choices[0]);
        else if (b.canSummon()) b.summon();
        b.step();
        b.drain();
      }
      return b;
    };
    const [a, c] = [play(), play()];
    expect(JSON.stringify(a.dealt)).toBe(JSON.stringify(c.dealt));
    expect(a.result).toBe(c.result);
    for (const k of ['tide', 'stone', 'umbra'] as const) expect(a.dealt[k]).toBeGreaterThan(0);
  });
});
