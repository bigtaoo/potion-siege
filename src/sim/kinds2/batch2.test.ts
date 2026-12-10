// Batch 2's potions in the sim (ref/design/s18-units-batch2.md): amber's aura and resin, the
// comet's shell and dust, the charm turning soldiers round, their six reactions, and a battle with
// all three that plays the same twice.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Battle } from '../battle';
import { RESIST } from '../enemies';
import { battleSetup, newMeta } from '../meta';
import { FP, ticks, toFp } from '../math/fixed';
import { react } from '../reactions';
import { runeOf } from '../runeCodes';
import { enemy, still } from '../stillField';
import type { Enemy, HeroKind, Projectile } from '../types';
import { auraOf, besides, sealOf } from './amber';
import { charmed } from './charm';
import { crowd, cometRadius } from './comet';
import { died, step, tick } from './ground';
import { hit } from './hits';
import { groundOf, N } from './state';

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

const put = (b: Battle, slot: number, kind: HeroKind, star = 1) => (b.slots[slot] = { id: 100 + slot, kind, star, slot, cooldown: 0 });

describe('amber', () => {
  it('stands beside the four sides of its cell, the corners too when wide, none off the grid', () => {
    expect(besides(8, false).sort((a, c) => a - c)).toEqual([1, 7, 9, 15]);
    expect(besides(8, true)).toHaveLength(8);
    expect(besides(0, false).sort((a, c) => a - c)).toEqual([1, 7]);
  });

  it('quickens the potions beside it, the largest aura counting, never another amber', () => {
    const b = still();
    groundOf(b);
    put(b, 8, 'amber');
    put(b, 10, 'amber', 2);
    put(b, 9, 'fire');
    put(b, 7, 'ice');
    put(b, 16, 'wind');
    step(b);
    const g = b.k2!;
    expect(auraOf(b, 2)).toBeGreaterThan(auraOf(b, 1));
    expect(g.aura![9]).toBe(Math.round(1000 * (1 - auraOf(b, 2))));
    expect(g.aura![7]).toBe(Math.round(1000 * (1 - auraOf(b, 1))));
    expect(g.aura![16]).toBeUndefined();
    expect(g.aura![8]).toBeUndefined();
    expect(g.aura![10]).toBeUndefined();
  });

  it('keeps no aura once no amber stands', () => {
    const b = still();
    groundOf(b);
    put(b, 8, 'amber');
    put(b, 9, 'fire');
    step(b);
    b.slots[8] = null;
    step(b);
    expect(b.k2!.aura).toBeUndefined();
  });

  it('leaves resin on its target, and its seal holds a soldier, an elite less, a boss not at all', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const elite = enemy(b, 700, 400);
    elite.elite = true;
    const boss = enemy(b, 900, 400);
    boss.kind = 'boss';
    hit(b, throwAt('amber', e, 10, ticks(1)), e);
    hit(b, throwAt('amber', elite, 10, ticks(5)), elite);
    hit(b, throwAt('amber', boss, 10, ticks(1)), boss);
    expect(lost(e)).toBe(10);
    expect(e.k2!.resin).toBe(ticks(H.amber.resinTime));
    expect(e.k2!.stun).toBe(ticks(1));
    expect(elite.k2!.stun).toBe(ticks(N.cards.sealElite));
    expect(boss.k2!.stun).toBe(0);
  });

  it('seals nothing without its card or talent', () => {
    const b = still();
    for (let n = 1; n <= 12; n++) expect(sealOf(b, n)).toBe(0);
  });

  it('counts a throw that finds nobody as wasted', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    hit(b, throwAt('amber', e, 7), null);
    expect(b.wasted.amber).toBe(toFp(7));
  });
});

describe('comet', () => {
  it('hits everything around where it lands, flyers too, and dusts the ones left standing', () => {
    const b = still();
    const r = cometRadius(b) / FP;
    const e = enemy(b, 500, 400);
    const near = enemy(b, 500 + r - 10, 400);
    near.kind = 'flyer';
    const far = enemy(b, 500 + r + 60, 400);
    hit(b, throwAt('comet', e, 40), null);
    expect(lost(e)).toBe(40);
    expect(lost(near)).toBe(40);
    expect(lost(far)).toBe(0);
    expect(e.k2!.dust).toBe(ticks(H.comet.dustTime));
    expect(far.k2).toBeUndefined();
  });

  it('counts a shell that lands on nobody as wasted', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const p = throwAt('comet', e, 30);
    b.enemies = [];
    hit(b, p, null);
    expect(b.wasted.comet).toBe(toFp(30));
  });

  it('looks for the thickest crowd on the ground, and the twin star for another one', () => {
    const b = still();
    const lone = enemy(b, 200, 400);
    const pack = [enemy(b, 800, 400), enemy(b, 830, 400), enemy(b, 860, 420)];
    const sky = [enemy(b, 500, 300), enemy(b, 510, 300), enemy(b, 520, 300), enemy(b, 530, 300)];
    for (const s of sky) s.kind = 'flyer';
    const r = cometRadius(b);
    expect(pack).toContain(crowd(b, b.enemies, r));
    expect(crowd(b, b.enemies, r, pack[1])).toBe(lone);
  });
});

describe('charm', () => {
  it('turns a soldier round once in its life, and it walks back up the road', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    e.speed = toFp(3);
    hit(b, throwAt('charm', e, 5), e);
    expect(lost(e)).toBe(5);
    expect(e.k2!.charm).toBe(ticks(H.charm.charmTime));
    const y = e.y;
    expect(tick(b, e)).toBe(true);
    expect(e.y).toBeLessThan(y);
    while (charmed(e)) tick(b, e);
    hit(b, throwAt('charm', e, 5), e);
    expect(charmed(e)).toBe(false);
  });

  it('only stops an elite a moment, and leaves a boss be', () => {
    const b = still();
    const elite = enemy(b, 500, 400);
    elite.elite = true;
    const boss = enemy(b, 700, 400);
    boss.kind = 'boss';
    hit(b, throwAt('charm', elite, 5), elite);
    hit(b, throwAt('charm', boss, 5), boss);
    expect(charmed(elite)).toBe(false);
    expect(elite.k2!.stun).toBe(ticks(H.charm.eliteStop));
    expect(boss.k2).toBeUndefined();
  });

  it(`charms no more than ${H.charm.max} at a time`, () => {
    const b = still();
    const all = [0, 1, 2, 3].map((i) => enemy(b, 200 + i * 150, 400));
    for (const e of all) hit(b, throwAt('charm', e, 1), e);
    expect(all.filter(charmed)).toHaveLength(H.charm.max);
  });

  it('holds up and hurts whoever a charmed one walks into', () => {
    const b = still();
    groundOf(b);
    const c = enemy(b, 500, 400);
    const o = enemy(b, 520, 400);
    hit(b, throwAt('charm', c, 1), c);
    step(b);
    expect(o.hp).toBeLessThan(o.maxHp);
    expect(o.k2!.hold).toBe(2);
    expect(tick(b, o)).toBe(true);
  });
});

describe('batch 2 reactions', () => {
  it('sets off static with lightning on resin: the bolt jumps on to two more', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const a = enemy(b, 580, 400);
    const c = enemy(b, 660, 400);
    hit(b, throwAt('amber', e, 1), e);
    react(b, e, 'lightning', toFp(100));
    expect(b.reactions.static).toBe(1);
    expect(lost(a)).toBeGreaterThan(0);
    expect(lost(c)).toBeGreaterThan(0);
  });

  it('gilds one with light on resin: its kill pays double', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    hit(b, throwAt('amber', e, 1), e);
    react(b, e, 'light', toFp(10));
    expect(b.reactions.gild).toBe(1);
    expect(e.k2!.gild).toBe(ticks(X.gild.time));
    const gold = e.gold;
    died(b, e);
    expect(e.gold).toBe(gold * X.gild.gold);
  });

  it('breaks burning dust into meteors with fire', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const under = enemy(b, 500, 400 - X.meteor.spread * 0.7);
    hit(b, throwAt('comet', e, 1), null);
    const before = under.hp;
    react(b, e, 'fire', toFp(100));
    expect(b.reactions.meteor).toBe(1);
    expect(under.hp).toBeLessThan(before);
  });

  it('runs a constellation with light along the dust: every dusted one around is hit, no other', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const dusted = enemy(b, 540, 400);
    hit(b, throwAt('comet', e, 1), null);
    const plain = enemy(b, 600, 400);
    const before = [dusted.hp, plain.hp];
    react(b, e, 'light', toFp(100));
    expect(b.reactions.constellation).toBe(1);
    expect(dusted.hp).toBeLessThan(before[0]);
    expect(plain.hp).toBe(before[1]);
  });

  it('waits with the heartbreak till the charm ends, then bursts', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const near = enemy(b, 540, 400);
    hit(b, throwAt('charm', e, 1), e);
    react(b, e, 'umbra', toFp(100));
    expect(b.reactions.heartbreak).toBe(0);
    const before = [e.hp, near.hp];
    while (charmed(e)) tick(b, e);
    expect(b.reactions.heartbreak).toBe(1);
    expect(e.hp).toBeLessThan(before[0]);
    expect(near.hp).toBeLessThan(before[1]);
  });

  it('spins a charmed one into a waltz with wind: all around pushed back up the road', () => {
    const b = still();
    const e = enemy(b, 500, 400);
    const near = enemy(b, 560, 400);
    hit(b, throwAt('charm', e, 1), e);
    react(b, e, 'wind', toFp(10));
    expect(b.reactions.waltz).toBe(1);
    expect(near.y).toBe(toFp(400) - toFp(X.waltz.push));
  });
});

describe('a battle with all three', () => {
  it('plays the same twice, and each of them deals damage', () => {
    const play = () => {
      const m = newMeta();
      m.unlocked = ['amber', 'comet', 'charm'];
      const b = new Battle(4, { ...battleSetup(m), lineup: ['fire', 'amber', 'comet', 'charm'] });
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
    for (const k of ['amber', 'comet', 'charm'] as const) expect(a.dealt[k]).toBeGreaterThan(0);
  });

  it('takes S19 runes like the older potions: a legendary sweep on each makes its hit land harder', () => {
    for (const kind of ['amber', 'comet', 'charm'] as const) {
      const lost1 = (runes?: number[]) => {
        const b = still(runes ? { ...battleSetup(newMeta()), runes: { [kind]: runes } } : undefined);
        const e = enemy(b, 500, 400, 100000);
        hit(b, throwAt(kind, e, 40), e);
        return lost(e);
      };
      expect(lost1([runeOf(2, 3)]), kind).toBeGreaterThan(lost1());
    }
  });
});
