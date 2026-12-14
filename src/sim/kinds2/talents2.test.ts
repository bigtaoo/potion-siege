// S18 batch 2's cards and talents in the sim: amber's thick and wide aura, its heart, resonance
// and seals; the comet's twin, twin star, far fall, long dust, crater and falling charge; the
// charm's long and elite charm, its crowd card, the fond bump, the brute's shove and the charm passed on.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Battle } from '../battle';
import { battleSetup } from '../battleSetup';
import { RESIST } from '../enemies';
import { FP, ticks, toFp } from '../math/fixed';
import { newMeta } from '../metaSchema';
import { enemy, still } from '../stillField';
import type { TalentPicks } from '../talents';
import { TargetPick } from '../targetPick';
import type { Enemy, Hero, HeroKind, Projectile } from '../types';
import { amberPick, aura, auraOf, besides, sealOf } from './amber';
import { charmed, charmTime, passOn } from './charm';
import { cometRadius } from './comet';
import { died, step } from './ground';
import { fire, hit } from './hits';
import { groundOf, N } from './state';

const H = N.heroes;
const C = N.cards;
const T = N.talents;

const gruntResist = RESIST.grunt;
beforeAll(() => {
  RESIST.grunt = {};
});
afterAll(() => {
  RESIST.grunt = gruntResist;
});

function field(talents: TalentPicks = {}, levels: Partial<Record<HeroKind, number>> = {}): Battle {
  const base = battleSetup(newMeta());
  return still({ ...base, talents, heroLevels: { ...base.heroLevels, ...levels } });
}

function throwAt(kind: HeroKind, on: Enemy, damage: number, k2?: number): Projectile {
  return { id: 1, kind, star: 1, x: on.x, y: on.y, px: on.x, py: on.y, targetId: on.id, tx: on.x, ty: on.y, damage: toFp(damage), ...(k2 ? { k2 } : {}) };
}

const put = (b: Battle, slot: number, kind: HeroKind, star = 1): Hero => (b.slots[slot] = { id: 100 + slot, kind, star, slot, cooldown: 0 });

/** Throws of `h` until the `n`th; the projectiles that `n`th throw left. */
function throwsUntil(b: Battle, h: Hero, n: number, at = b.enemies[0]) {
  for (let i = 1; i <= n; i++) {
    b.projectiles = [];
    fire(b, h, at, new TargetPick(b));
  }
  return b.projectiles;
}

describe('amber cards and talents', () => {
  it('thickens its aura with the level, the card, and the thick talent', () => {
    const plain = auraOf(field(), 1);
    const b = field({ amber: [1, -1] }, { amber: 3 });
    b.skills.amberAura = 1;
    expect(auraOf(b, 1)).toBeCloseTo(plain + 2 * H.amber.auraLevel + C.auraPlus + T.thickAura, 6);
    expect(auraOf(b, 9)).toBeCloseTo(auraOf(b, H.amber.aura.length), 6);
  });

  it('reaches the corners with the wide talent, quickens more with the heart, and tunes the reactions with resonance', () => {
    const b = field({ amber: [0, 0] });
    groundOf(b);
    b.skills.amberHeart = 1;
    const a = put(b, 8, 'amber');
    const corner = besides(8, true).find((s) => !besides(8, false).includes(s))!;
    put(b, corner, 'fire');
    aura(b);
    const cut = auraOf(b, a.star);
    expect(b.k2!.aura![corner]).toBe(Math.round((1000 * (1 - cut)) / (1 + C.heart)));
    expect(b.k2!.tune).toEqual({ fire: 1 + T.tune });
  });

  it('seals every sealEvery-th throw with its talent, every card sealEvery-th with the card', () => {
    const t = field({ amber: [-1, 1] });
    expect(sealOf(t, T.sealEvery)).toBe(T.sealTime);
    expect(sealOf(t, T.sealEvery - 1)).toBe(0);
    const c = field();
    c.skills.amberSeal = 1;
    expect(sealOf(c, C.sealEvery)).toBe(C.sealTime);
  });

  it('throws at what the strongest potion beside it last threw at, else the front', () => {
    const b = field();
    const one = enemy(b, 500, 700);
    const two = enemy(b, 500, 300);
    const front = new TargetPick(b).front[0];
    const back = front === one ? two : one;
    put(b, 8, 'amber');
    put(b, 9, 'fire', 2);
    put(b, 7, 'ice', 1);
    expect(amberPick(new TargetPick(b), b)).toBe(front);
    b.projectiles = [{ ...throwAt('ice', front, 1) }, { ...throwAt('fire', back, 1) }];
    expect(amberPick(new TargetPick(b), b)).toBe(back);
    b.enemies = b.enemies.filter((e) => e !== back);
    expect(amberPick(new TargetPick(b), b)).toBe(front);
  });
});

describe('comet cards and talents', () => {
  it('throws a twin shell with the card and a twin star at another crowd with the talent', () => {
    const b = field({ comet: [-1, 0] });
    b.skills.cometTwin = 1;
    const a = enemy(b, 300, 300);
    enemy(b, 320, 300);
    const far = enemy(b, 800, 300);
    enemy(b, 820, 300);
    expect(throwsUntil(b, put(b, 0, 'comet'), 3, a)).toHaveLength(1);
    const shots = throwsUntil(b, put(b, 0, 'comet'), 1, a);
    expect(shots).toHaveLength(3);
    expect(shots[1].tx).toBe(shots[0].tx + toFp(50));
    expect([far.id, b.enemies[3].id]).toContain(shots[2].targetId);
  });

  it('falls wider with the far fall, dusts longer with the long dust, and leaves a crater with its card', () => {
    const b = field({ comet: [0, -1] });
    expect(cometRadius(b)).toBe(toFp(H.comet.radius * (1 + T.farFall)));
    const d = field({ comet: [1, -1] });
    d.skills.cometCrater = 1;
    const e = enemy(d, 500, 400);
    hit(d, throwAt('comet', e, 1), null);
    expect(e.k2!.dust).toBe(ticks(H.comet.dustTime + T.longDust));
    expect(d.k2!.pools[d.k2!.pools.length - 1]).toMatchObject({ kind: 'crater', time: ticks(C.craterTime) });
  });

  it(`charges the commander off a shell that kills ${T.fallKills} or more, with the talent`, () => {
    const b = field({ comet: [-1, 1] });
    const all = [0, 1, 2].map((i) => enemy(b, 500 + i * 10, 400, 1));
    b.charge = 0;
    hit(b, throwAt('comet', all[0], 5), null);
    expect(all.every((e) => e.hp <= 0)).toBe(true);
    expect(b.charge).toBe(T.fallCharge);
  });
});

describe('charm cards and talents', () => {
  it('charms longer with the long charm and its card', () => {
    const b = field({ charm: [0, -1] });
    b.skills.charmTime = 1;
    expect(charmTime(b)).toBeCloseTo(H.charm.charmTime + C.charmTime + T.longCharm, 6);
  });

  it('turns an elite round once with the elite charm talent', () => {
    const b = field({ charm: [1, -1] });
    const elite = enemy(b, 500, 400);
    elite.elite = true;
    hit(b, throwAt('charm', elite, 1), elite);
    expect(elite.k2!.charm).toBe(ticks(T.eliteCharm));
  });

  it('charms the nearest plain one too every crowdEvery-th throw with the crowd card', () => {
    const b = field();
    b.skills.charmCrowd = 1;
    const e = enemy(b, 500, 400);
    const near = enemy(b, 560, 400);
    enemy(b, 900, 400).elite = true;
    expect(throwsUntil(b, put(b, 0, 'charm'), C.crowdEvery - 1, e)[0].k2).toBeUndefined();
    const [p] = throwsUntil(b, put(b, 0, 'charm'), 1, e);
    expect(p.k2).toBe(1);
    hit(b, { ...p, tx: e.x, ty: e.y }, e);
    expect(charmed(e) && charmed(near)).toBe(true);
  });

  it('bumps harder with the fond talent, and a charmed brute with its card shoves them back', () => {
    const plain = field();
    groundOf(plain);
    const pc = enemy(plain, 500, 400);
    const po = enemy(plain, 520, 400);
    hit(plain, throwAt('charm', pc, 1), pc);
    step(plain);

    const b = field({ charm: [-1, 0] });
    groundOf(b);
    b.skills.charmBrute = 1;
    const c = enemy(b, 500, 400);
    c.kind = 'brute';
    const o = enemy(b, 520, 400);
    hit(b, throwAt('charm', c, 1), c);
    const y = o.y;
    step(b);
    expect(o.maxHp - o.hp).toBeGreaterThan(po.maxHp - po.hp);
    expect(o.y).toBe(y - toFp(C.brutePush));
    step(b);
    expect(o.y).toBe(y - toFp(C.brutePush));
  });

  it('passes a charm on to the nearest plain one when a charmed one dies, once, with the talent', () => {
    const b = field({ charm: [-1, 1] });
    groundOf(b);
    const c = enemy(b, 500, 400);
    const next = enemy(b, 600, 400);
    hit(b, throwAt('charm', c, 1), c);
    c.hp = 0;
    passOn(b, c);
    expect(charmed(next) && next.k2!.jumped).toBe(true);
    next.hp = 0;
    const third = enemy(b, 700, 400);
    died(b, next);
    expect(charmed(third)).toBe(false);
    expect(lostOf(third)).toBe(0);
  });
});

const lostOf = (e: Enemy) => (e.maxHp - e.hp) / FP;
