// The new potions' throws and where they land (ref/design/s18-units-batch1.md, 二):
//  tide   a wave: the target the whole hit, all around it a share, and every one of them soaked
//         (slowed, carrying the water); the surge card makes every 4th wave double, the ebb
//         talent mends the wall off a big one, the undertow drags the soaked back
//  stone  a quake: all around the whole hit, stunned a moment (an elite less, a boss not), the
//         earth left on them, a mole underground thrown up; the aftershock talent quakes again,
//         the boulder talent rolls every 5th down a lane of the road
//  umbra  a hex on one: it takes more from everything (the larger of it and the rust), and one
//         left weak enough (no boss, no elite) is finished off; the split talent hexes three
//  amber, comet, charm (batch 2): their own files, amber.ts, comet.ts, charm.ts

import type { Battle } from '../battle';
import { discharge, harm, slow, splash } from '../damage';
import { slotCenter } from '../field';
import type { Kind2 } from '../kinds2Hooks';
import { dist2, FP, pm, ticks, times, toFp } from '../math/fixed';
import { react } from '../reactions';
import { shoot } from '../shots';
import type { TargetPick } from '../targetPick';
import { within } from '../targets';
import { BALANCE, isBoss, type Enemy, type Hero, type Projectile } from '../types';
import { resin, sealOf } from './amber';
import { CROWD, enchant } from './charm';
import { blast, throwComets } from './comet';
import { groundOf, hexCap, k2Of, N, perk, soaked, talent } from './state';

const B = BALANCE;
const C = N.cards;
const T = N.talents;
const SURGE = 1;
const BOULDER = 2;

export function fire(b: Battle, h: Hero, target: Enemy, pick: TargetPick): void {
  // the battle's part made on the first throw: amber's aura and the charmed ones' bumps run from it
  groundOf(b);
  const n = (b.shotCount.get(h.id) ?? 0) + 1;
  b.shotCount.set(h.id, n);
  const from = slotCenter(h.slot);
  const base = b.fixed.damage[h.kind][h.star - 1];
  if (h.kind === 'comet') return throwComets(b, h, n, target, base, toFp(from.x), toFp(from.y - 40));
  let k2 = 0;
  if (h.kind === 'amber') k2 = ticks(sealOf(b, n));
  if (h.kind === 'charm' && b.skills.charmCrowd > 0 && n % C.crowdEvery === 0) k2 = CROWD;
  if (h.kind === 'tide' && b.skills.tideSurge > 0 && n % C.surgeEvery === 0) k2 = SURGE;
  if (h.kind === 'stone' && talent(b, 'stone', 1, 1) && n % T.boulderEvery === 0) k2 = BOULDER;
  const at = [target];
  if (h.kind === 'umbra' && talent(b, 'umbra', 1, 1) && n % T.splitEvery === 0) {
    for (const e of pick.front) if (at.length < T.splitTargets && !at.includes(e) && !isBoss(e.kind)) at.push(e);
  }
  for (const e of at) {
    b.events.push({ type: 'shot', slot: h.slot, projectile: b.nextId });
    shoot(b, h.kind, h.star, toFp(from.x), toFp(from.y - 40), e, base, k2 ? { k2 } : {});
  }
}

export function hit(b: Battle, p: Projectile, target: Enemy | null): void {
  const kind = p.kind as Kind2;
  if (kind === 'amber') resin(b, p, target);
  else if (kind === 'comet') blast(b, p);
  else if (kind === 'charm') enchant(b, p, target);
  else if (kind === 'tide') wave(b, p);
  else if (kind === 'stone') quake(b, p.tx, p.ty, quakeRadius(b), p.damage, p.targetId, p.k2 === BOULDER, true);
  else hex(b, p, target);
}

function wave(b: Battle, p: Projectile): void {
  const H = N.heroes.tide;
  let radius = toFp(H.radius * (1 + C.reach * b.skills.tideReach + (talent(b, 'tide', 0, 0) ? T.farWave : 0)));
  if (p.k2 === SURGE) radius = times(radius, pm(C.surgeSize));
  let n = 0;
  for (const e of b.enemies) {
    if (e.hp <= 0 || e.under || !within(e, p.tx, p.ty, radius)) continue;
    const dealt = e.id === p.targetId ? p.damage : times(times(p.damage, pm(H.splash)), splash(e));
    const wet = soaked(e);
    harm(b, e, dealt, 'tide');
    discharge(b, e);
    react(b, e, 'tide', dealt);
    soak(b, e);
    if (wet && talent(b, 'tide', 1, 1) && !isBoss(e.kind)) e.y -= toFp(T.undertow);
    n++;
  }
  if (n === 0) b.wasted.tide += p.damage;
  if (n >= T.ebbMin && talent(b, 'tide', 1, 0)) b.wall = Math.min(b.wallMax, b.wall + times(b.wallMax, pm(T.ebbHeal)));
  b.events.push({ type: 'hit', kind: 'tide', x: p.tx / FP, y: p.ty / FP, radius: radius / FP });
}

/** Soaks `e`: slowed (a boss less, more with the perk) and wet, the water on it for a reaction. */
export function soak(b: Battle, e: Enemy): void {
  if (e.hp <= 0) return;
  const H = N.heroes.tide;
  const time = ticks(H.soakTime + (talent(b, 'tide', 0, 1) ? T.longSoak : 0));
  k2Of(e).soak = Math.max(e.k2!.soak, time);
  slow(e, isBoss(e.kind) ? H.bossSoakSlow : H.soakSlow + N.perks.tidePlus * perk(b, 'tide'), time);
}

export function quakeRadius(b: Battle): number {
  return toFp(N.heroes.stone.radius * (1 + C.reach * b.skills.stoneReach));
}

/** A quake at (x, y): everything within `radius` (FP) takes `damage` (FP; a boulder rolls a lane
 *  of the road instead), is stunned and left with the earth. `first` only for the throw itself:
 *  its aftershock comes later and quakes no further. */
export function quake(b: Battle, x: number, y: number, radius: number, damage: number, targetId: number, boulder: boolean, first: boolean): void {
  const H = N.heroes.stone;
  const lane = toFp(T.boulderLane);
  let n = 0;
  for (const e of b.enemies) {
    if (e.hp <= 0) continue;
    // the quake reaches under the road too (within() never finds a mole down there)
    const r = radius + e.radius;
    if (boulder ? Math.abs(e.x - x) > lane + e.radius : dist2(e.x - x, e.y - y) > r * r) continue;
    if (e.under) pop(b, e);
    if (b.skills.stoneShatter > 0 && e.plate) e.plate = Math.min(e.plate, 1);
    const dealt = b.skills.stoneShatter > 0 && e.elite ? times(damage, 1000 + pm(C.shatterElite)) : damage;
    harm(b, e, dealt, 'stone');
    discharge(b, e);
    react(b, e, 'stone', dealt);
    const k = k2Of(e);
    k.earth = Math.max(k.earth, ticks(H.earthTime));
    stun(b, e);
    if (e.atWall && talent(b, 'stone', 1, 0)) b.wall = Math.min(b.wallMax, b.wall + times(b.wallMax, pm(T.guardHeal)));
    n++;
  }
  if (n === 0 && first) b.wasted.stone += damage;
  if (first && talent(b, 'stone', 0, 0)) {
    groundOf(b).later.push({ at: b.time + ticks(T.aftershock), x, y, radius, damage: times(damage, pm(T.aftershockPower)), targetId });
  }
  b.events.push({ type: 'hit', kind: 'stone', x: x / FP, y: y / FP, radius: (boulder ? -lane : radius) / FP });
}

function stun(b: Battle, e: Enemy): void {
  const H = N.heroes.stone;
  const k = k2Of(e);
  if (isBoss(e.kind)) {
    // only the tremor card dazes a boss, and only every few seconds
    if (b.skills.stoneTremor > 0 && k.tremor <= 0) {
      k.stun = Math.max(k.stun, ticks(C.tremorStun));
      k.tremor = ticks(C.tremorEvery);
    }
    return;
  }
  const extra = N.perks.stonePlus * perk(b, 'stone') + (talent(b, 'stone', 0, 1) ? T.fault : 0);
  k.stun = Math.max(k.stun, ticks((e.elite ? H.eliteStun : H.stun) + extra));
}

/** A mole the quake catches underground comes up dazed and walks on (sim/army/ways.ts). */
function pop(b: Battle, e: Enemy): void {
  e.under = false;
  e.step = 2;
  e.timer = ticks(N.heroes.stone.popStun);
  b.events.push({ type: 'dig', x: e.x / FP, y: e.y / FP, down: false });
}

function hex(b: Battle, p: Projectile, e: Enemy | null): void {
  if (!e) {
    b.wasted.umbra += p.damage;
    return;
  }
  harm(b, e, p.damage, 'umbra');
  discharge(b, e);
  react(b, e, 'umbra', p.damage);
  b.events.push({ type: 'hit', kind: 'umbra', x: e.x / FP, y: e.y / FP, radius: e.radius / FP });
  if (e.hp <= 0) return;
  curse(b, e);
  const H = N.heroes.umbra;
  const line = H.execute + C.reapPlus * b.skills.umbraReap + (talent(b, 'umbra', 0, 0) ? T.reap : 0);
  if (isBoss(e.kind) || e.elite || e.hp > times(e.maxHp, pm(line))) return;
  // finished off: what was left counts as the umbra's
  b.dealt.umbra += e.hp;
  e.hp = 0;
  b.events.push({ type: 'reap', x: e.x / FP, y: e.y / FP });
  if (talent(b, 'umbra', 1, 0)) b.charge = Math.min(B.commander.charge, b.charge + T.nightCharge);
  if (b.skills.umbraNight > 0) for (const o of b.enemies) if (o !== e && o.hp > 0 && within(o, e.x, e.y, toFp(C.night))) curse(b, o);
}

/** Hexes `e`: more damage taken for a while, up to the rust's own ceiling. */
export function curse(b: Battle, e: Enemy): void {
  const H = N.heroes.umbra;
  const k = k2Of(e);
  k.hex = Math.max(k.hex, Math.min(hexCap(b), pm(H.hex + C.hexPlus * b.skills.umbraHex)));
  k.hexTime = Math.max(k.hexTime, ticks(H.hexTime + (talent(b, 'umbra', 0, 1) ? T.longHex : 0)));
}
