// The new army's ways (ref/design/s16-enemies-goals.md, 2.2): the drill mole's dive under the
// road, the shield tortoise's iron shield, the stilt mortar's stand and shells, and the brass egg
// cracking into mites. Each keeps its step and the ticks left of it on itself (`step`, `timer`).

import type { Battle } from '../battle';
import { K } from '../field';
import { FP, muldiv, pm, ticks, times, toFp } from '../math/fixed';
import { BALANCE, type Enemy, type HeroKind } from '../types';
import A from './army.json';

const E = BALANCE.enemies;

/** How far down the road `e` is, permille: 0 at the top edge, 1000 at the wall's front. */
export function along(b: Battle, e: Enemy): number {
  return muldiv(e.y - K.top, 1000, Math.max(FP, b.wallFront(e.x) - K.top));
}

/** Sets up a new one of the army as it comes on. */
export function arm(e: Enemy): void {
  switch (e.kind) {
    case 'mole':
    case 'mortar':
    case 'egg':
    case 'beacon':
      e.army = true;
      e.step = 0;
      e.timer = 0;
      break;
    case 'shield':
      e.plate = e.plateMax = times(e.hp, pm(A.shield.plate));
      break;
    default:
    // the old kinds and the mites have no ways of their own
  }
}

/** The mole: on the surface to the dive line, then under the road (nothing finds it there) to the
 *  surface line, where it comes up dazed. Slowed at the dive line, it cannot dig the frozen ground
 *  and walks on; it digs once. Step 0 before the dive, 1 under, 2 dazed, 3 walking on. */
function mole(b: Battle, e: Enemy): boolean {
  const M = A.mole;
  const a = along(b, e);
  if (!e.step) {
    if (a < pm(M.dive)) return false;
    if (e.slowTime > 0) {
      e.step = 3;
      return false;
    }
    e.step = 1;
    e.under = true;
    b.events.push({ type: 'dig', x: e.x / FP, y: e.y / FP, down: true });
  }
  if (e.step === 1) {
    if (a >= pm(M.surface)) {
      e.under = false;
      e.step = 2;
      e.timer = ticks(M.stun);
      b.events.push({ type: 'dig', x: e.x / FP, y: e.y / FP, down: false });
      return true;
    }
    e.y += muldiv(e.speed, M.underSpeed, E.mole.speed);
    return true;
  }
  if (e.step === 2) {
    if (--e.timer! <= 0) e.step = 3;
    return true;
  }
  return false;
}

/** The mortar: walks to its stand, sets up, and lobs a shell at the wall every `every`, each
 *  landing `flight` later. Blown back off its stand, it walks back and sets up again (a shell
 *  already in the air still lands). Step 0 walking, 1 setting up, 2 firing. */
function mortar(b: Battle, e: Enemy): boolean {
  const M = A.mortar;
  const off = along(b, e) < pm(M.stand - M.slack);
  if (!e.step) {
    if (along(b, e) < pm(M.stand)) return false;
    e.step = 1;
    e.timer = ticks(M.setup);
    return true;
  }
  if (e.step === 1) {
    if (off) e.step = 0;
    else if (--e.timer! <= 0) {
      e.step = 2;
      e.timer = ticks(M.every);
    }
    return !off;
  }
  const flight = ticks(M.flight);
  if (off && e.timer! > flight) {
    e.step = 0;
    return false;
  }
  if (--e.timer! === flight) {
    const ty = b.wallFront(e.x);
    b.events.push({ type: 'shell', x: e.x / FP, y: e.y / FP, tx: e.x / FP, ty: ty / FP, flight });
  }
  if (e.timer! <= 0) {
    b.wall -= times(toFp(M.blast), e.heft);
    b.events.push({ type: 'blast', x: e.x / FP, y: b.wallFront(e.x) / FP });
    e.step = off ? 0 : 2;
    e.timer = ticks(M.every);
  }
  return true;
}

/** One tick of one of the army; true when it moved itself (or stood) and the march is skipped. */
export function wayTick(b: Battle, e: Enemy): boolean {
  if (e.kind === 'mole') return mole(b, e);
  if (e.kind === 'mortar') return mortar(b, e);
  return false;
}

/** Damage on the tortoise's shield: what is left for its body. Poison and burns, lightning and
 *  light go round it; frost is cold enough to crack it, the acid pool eats it, rust works on it. */
export function plate(b: Battle, e: Enemy, damage: number, by: HeroKind | undefined, dot: boolean): number {
  const S = A.shield;
  if (by && (dot || S.bypass.includes(by))) return damage;
  const into = times(times(damage, pm(by === 'ice' ? S.ice : !by && dot ? S.acid : 1)), 1000 + b.fixed.rustStep * e.rust);
  if (into <= 0) return 0;
  if (by) b.dealt[by] += Math.min(e.plate!, into);
  if (into < e.plate!) {
    e.plate! -= into;
    return 0;
  }
  const rest = muldiv(damage, into - e.plate!, into);
  e.plate = 0;
  e.speed = muldiv(e.speed, S.bare, E.shield.speed);
  b.events.push({ type: 'plate', x: e.x / FP, y: e.y / FP });
  return rest;
}

/** One of the army is down: an egg cracks into its mites, which run on from where it fell. */
export function died(b: Battle, e: Enemy): void {
  if (e.kind !== 'egg') return;
  const G = A.egg;
  const hp = muldiv(e.maxHp, pm(E.mite.hp), pm(E.egg.hp));
  for (let i = 0; i < G.mites; i++) {
    const s = { at: 0, kind: 'mite' as const, hp, gold: e.gold, heft: times(e.heft, G.heft) };
    b.hatch.push({ s, x: e.x + Math.round((i - (G.mites - 1) / 2) * toFp(G.spread)), y: e.y });
  }
  b.events.push({ type: 'split', x: e.x / FP, y: e.y / FP });
}
