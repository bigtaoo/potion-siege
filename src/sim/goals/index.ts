// The stage goals of chapters 2-5 (ref/design/s16-enemies-goals.md, 三): hold the wall until
// the clock runs out, see the supply cart down the road to the wall, or break the clockwork
// beacon at the top of the road. Won, what is left on the field falls apart where it stands.

import type { GoalState } from '../armyHooks';
import A from '../army/army.json';
import { along } from '../army/ways';
import type { Battle } from '../battle';
import { K } from '../field';
import { dist, FP, muldiv, pm, ticks, times, toFp } from '../math/fixed';
import { spawn } from '../spawn';
import { BALANCE, type Enemy } from '../types';
import { bossForStage, bossHpWave, bossWavesFor, crowdOf } from '../waves';
import { holdWaves, plainWaves } from './flow';

const E = BALANCE.enemies;
const C = A.escort;
const N = A.beacon;

const beaconOf = (b: Battle): Enemy | undefined => b.enemies.find((e) => e.kind === 'beacon');
/** The stage's chapter, 0-based, for the goals' per-chapter numbers. */
const chapter = (b: Battle): number => Math.min(5, Math.ceil(b.setup.stage / 10)) - 1;

/** Where the cart's road ends: its front at the wall's. */
const cartEnd = (b: Battle, g: GoalState): number => b.wallFront(g.x!) - toFp(C.radius);

/** A goal battle's state at its start; a beacon stage puts its beacon up. */
export function goal(b: Battle): GoalState {
  const id = b.setup.goal!;
  const stage = b.setup.stage;
  const ch = chapter(b);
  if (id === 'hold') return { id, left: ticks(A.hold.time[ch]) };
  if (id === 'escort') return { id, left: 0, hp: toFp(C.hp[ch]), max: toFp(C.hp[ch]), x: toFp(C.x), y: K.top };
  // the beacon is as tough as the stage's last boss, `beacon.hp` (per chapter) times over
  const bossWaves = b.setup.modifiers?.bossWaves ?? bossWavesFor(stage);
  const last = bossWaves[bossWaves.length - 1];
  const boss = E[bossForStage(stage)].hp;
  const hp = Math.round(crowdOf(bossHpWave(stage, last)).hp * boss * N.hp[ch] * FP * b.setup.enemyHp);
  spawn(b, { at: 0, kind: 'beacon', hp }, { x: toFp(C.x), y: K.top + toFp(N.radius) });
  return { id, left: 0 };
}

/** The beacon's pulse spurs on what stands near it; its call brings two grunts from its foot. */
function beaconStep(b: Battle, bc: Enemy): void {
  if (b.time % ticks(N.pulseEvery) === 0) {
    const r = toFp(N.pulseRadius);
    for (const e of b.enemies) {
      if (e === bc || e.spur || dist(e.x - bc.x, e.y - bc.y) > r + e.radius) continue;
      e.speed = times(e.speed, pm(N.spur));
      e.spur = ticks(N.spurTime);
    }
    b.events.push({ type: 'pulse', x: bc.x / FP, y: bc.y / FP, radius: N.pulseRadius });
  }
  if (b.time % ticks(N.callEvery) === 0) {
    const hp = Math.round(crowdOf(Math.max(1, b.wave)).hp * E.grunt.hp * FP * b.setup.enemyHp);
    for (let i = 0; i < N.calls; i++) {
      const x = bc.x + Math.round((i - (N.calls - 1) / 2) * 2 * bc.radius);
      spawn(b, { at: 0, kind: 'grunt', hp }, { x, y: bc.y + bc.radius });
    }
  }
}

/** The cart rolls on from `escort.fromWave` while nothing bites it. */
function cartStep(b: Battle, g: GoalState): void {
  const end = cartEnd(b, g);
  if (b.wave >= C.fromWave && !b.enemies.some((e) => e.bite)) {
    g.y = Math.min(end, g.y! + Math.max(1, Math.trunc((end - K.top) / ticks(C.time[chapter(b)]))));
  }
  g.left = muldiv(g.y! - K.top, 1000, Math.max(FP, end - K.top));
}

export function waves(b: Battle): void {
  const g = b.goal!;
  if (g.id === 'hold') return holdWaves(b, g);
  if (g.id === 'escort') cartStep(b, g);
  const bc = g.id === 'beacon' ? beaconOf(b) : undefined;
  if (bc && b.time > 0) beaconStep(b, bc);
  plainWaves(b, g, g.id === 'beacon');
}

/** A goal battle's tick for `e`: a spur wears off, the beacon stands where it was put, and one
 *  that has reached the cart stops and bites it. True when it is to march no further. */
export function goalTick(b: Battle, e: Enemy): boolean {
  const g = b.goal!;
  if (e.spur && --e.spur <= 0) {
    e.spur = 0;
    e.speed = muldiv(e.speed, 1000, pm(N.spur));
  }
  if (e.kind === 'beacon') {
    e.x = toFp(C.x);
    e.y = K.top + toFp(N.radius);
    return true;
  }
  if (g.id !== 'escort' || e.under || e.kind === 'mortar' || g.hp! <= 0) return false;
  e.bite = dist(e.x - g.x!, e.y - g.y!) <= toFp(C.radius) + e.radius;
  if (!e.bite) return false;
  e.atWall = false;
  g.hp = Math.max(0, g.hp! - times(K.wallDps[e.kind], e.heft));
  return true;
}

/** Which way a goal battle's potions look: on an escort stage, at the cart's biters first (as at
 *  those at the wall); on a beacon stage, at the beacon only when nothing walks the lower part of
 *  the road, and then at it first. */
export function front(b: Battle, list: Enemy[]): Enemy[] {
  if (b.goal!.id === 'escort') {
    const biters = list.filter((e) => e.bite);
    return biters.length > 0 ? [...biters, ...list.filter((e) => !e.bite)] : list;
  }
  if (b.goal!.id !== 'beacon') return list;
  const bc = list.find((e) => e.kind === 'beacon');
  if (!bc) return list;
  const rest = list.filter((e) => e !== bc);
  return rest.some((e) => along(b, e) >= pm(N.lower)) ? rest : [bc, ...rest];
}

/** What is left on the field falls apart; the waves still to come stay away. */
function crumble(b: Battle): void {
  b.events.push({ type: 'crumble', at: b.enemies.map((e) => ({ x: e.x / FP, y: e.y / FP })) });
  b.enemies = [];
  b.pending = [];
  b.projectiles = [];
}

/** Won (true), lost (false) or still on (null), the wall still up. */
export function end(b: Battle): boolean | null {
  const g = b.goal!;
  if (g.id === 'escort' && g.hp! <= 0) return false;
  const won = g.id === 'hold' ? g.left <= 0 : g.id === 'escort' ? g.y! >= cartEnd(b, g) : !beaconOf(b);
  if (!won) return null;
  crumble(b);
  return true;
}
