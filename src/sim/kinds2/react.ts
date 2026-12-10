// The new potions' reactions (ref/design/s18-units-batch1.md, 三), either potion first:
//   tide + lightning  conduct     the current runs down the water: every soaked one around is hit
//   tide + ice        flashFreeze the soaked one freezes solid (a boss slowed instead)
//   tide + vine       overgrow    the roots run along the water: the tangle held longer and passed on
//   tide + stone      mud         a pool of mud on the road: all in it slowed
//   stone + fire      magma       magma out of the cracked ground: a pool that burns
//   stone + wind      sandstorm   the dust blown up: all around blinded, no bite at the wall
//   umbra + light     eclipse     all around blinded (standing, no bite) and hurt
//   umbra + poison    blight      when the hexed one dies, its poison passes on (kinds2/ground.ts)
//   arcane + any of theirs        resonance, as with every other element
// and batch 2's six (amber's resin, comet's dust, the charm on a charmed one: react2.ts).
// The same rules as reactions.ts: one reaction an enemy every `cooldown`, the element it used up
// gone; the hit's own element left after.

import type { Battle } from '../battle';
import { freeze, harm, slow, splash } from '../damage';
import { isKind2 } from '../kinds2Hooks';
import { root } from '../lateHits';
import { FP, pm, ticks, times, toFp } from '../math/fixed';
import { reactionPower } from '../reactionPower';
import { within } from '../targets';
import { BALANCE, isBoss, type Enemy, type HeroKind, type ReactionId } from '../types';
import { free2, pair2, setOff2 } from './react2';
import { earthy, groundOf, hexed, k2Of, N, soaked } from './state';

const X = N.reactions;
type Mine = 'water' | 'earth' | 'hex' | 'resin' | 'dust' | 'charm';
const MINE: Partial<Record<HeroKind, Mine>> = { tide: 'water', stone: 'earth', umbra: 'hex', amber: 'resin', comet: 'dust', charm: 'charm' };
type Theirs = 'fire' | 'ice' | 'lightning' | 'poison' | 'light' | 'vine';

/** The reaction of a hit by `by` with an element `on` carries (one of the new or an old one). */
export function pairOf(by: HeroKind, on: Mine | Theirs): ReactionId | null {
  const a = MINE[by] ?? by;
  if (a === on) return null;
  if (by === 'arcane') return Object.values(MINE).includes(on as Mine) ? 'resonance' : null;
  const pair = [a, on].sort().join('+');
  switch (pair) {
    case 'lightning+water':
      return 'conduct';
    case 'ice+water':
      return 'flashFreeze';
    case 'vine+water':
      return 'overgrow';
    case 'earth+water':
      return 'mud';
    case 'earth+fire':
      return 'magma';
    case 'earth+wind':
      return 'sandstorm';
    case 'hex+light':
      return 'eclipse';
    case 'hex+poison':
      return 'blight';
  }
  return pair2(pair);
}

/** The elements on `e` the new potions react with: theirs first, then the old ones. */
function onIt(e: Enemy, by: HeroKind): (Mine | Theirs)[] {
  const out: (Mine | Theirs)[] = [];
  if (soaked(e)) out.push('water');
  if (earthy(e)) out.push('earth');
  if (hexed(e)) out.push('hex');
  if (e.k2?.resin) out.push('resin');
  if (e.k2?.dust) out.push('dust');
  if (e.k2?.charm) out.push('charm');
  // an old potion only reacts here with the new elements: its own pairs are reactions.ts's
  if (!isKind2(by)) return out;
  if ((e.shockTime ?? 0) > 0) out.push('lightning');
  if ((e.frostTime ?? 0) > 0) out.push('ice');
  if ((e.tangleTime ?? 0) > 0 && !e.tangleUsed) out.push('vine');
  if (e.scorchTime > 0) out.push('fire');
  if ((e.glareTime ?? 0) > 0) out.push('light');
  if (e.poisonTime > 0) out.push('poison');
  return out;
}

function useUp(e: Enemy, on: Mine | Theirs): void {
  const k = e.k2;
  if (on === 'water') k!.soak = 0;
  else if (on === 'earth') k!.earth = 0;
  else if (on === 'hex') {
    k!.hexTime = 0;
    k!.hex = 0;
  } else if (on === 'resin' || on === 'dust') k![on] = 0;
  // the charm stays on: the heartbreak waits for it to end, the waltz spins it
  else if (on === 'lightning') e.shockTime = 0;
  else if (on === 'ice') e.frostTime = 0;
  else if (on === 'vine') e.tangleUsed = true;
  else if (on === 'fire') e.scorchTime = 0;
  else if (on === 'light') e.glareTime = 0;
  // the poison stays on for the blight to pass on
}

/** reactions.ts's hook: true when the hit was the new potions' to finish (by one of them). */
export function react(b: Battle, e: Enemy, by: HeroKind, damage: number): boolean {
  if (e.hp > 0) {
    for (const on of onIt(e, by)) {
      const id = pairOf(by, on);
      if (!id) continue;
      // the storm tide's current runs whatever the cooldown
      const free = (id === 'conduct' && b.skills.tideStorm > 0) || free2(b, id);
      if ((e.reactTime ?? 0) > 0 && !free) break;
      e.reactTime = ticks(BALANCE.reactions.cooldown);
      useUp(e, on);
      setOff(b, e, id, by, damage);
      break;
    }
  }
  return isKind2(by);
}

function around(b: Battle, e: Enemy, radius: number, only?: (o: Enemy) => boolean): Enemy[] {
  const out = [e];
  for (const o of b.enemies) if (o !== e && o.hp > 0 && within(o, e.x, e.y, radius) && (!only || only(o))) out.push(o);
  return out;
}

function setOff(b: Battle, e: Enemy, id: ReactionId, by: HeroKind, damage: number): void {
  const { power, reach } = reactionPower(b, id, by);
  const P = (x: number) => pm(x * power);
  const T = (x: number) => ticks(x * power);
  const R = (x: number) => toFp(Math.round(x * reach));
  let radius = 0;
  switch (id) {
    case 'conduct': {
      const C = X.conduct;
      radius = R(C.radius);
      const max = b.skills.tideStorm > 0 ? C.stormMax : C.max;
      const hit = times(damage, P(C.damage));
      for (const o of around(b, e, radius, soaked).slice(0, max)) harm(b, o, hit, by);
      break;
    }
    case 'flashFreeze': {
      const C = X.flashFreeze;
      if (isBoss(e.kind)) slow(e, C.bossSlow, T(C.time));
      else freeze(b, e, C.time * power, damage);
      break;
    }
    case 'overgrow': {
      const C = X.overgrow;
      radius = R(C.radius);
      const V = BALANCE.heroes.vine;
      if ((e.tangleTime ?? 0) > 0) {
        e.slowTime = times(e.slowTime, pm(C.hold));
        e.tangleTime = times(e.tangleTime!, pm(C.hold));
      } else root(e, T(V.rootTime * C.hold));
      let n = 0;
      for (const o of around(b, e, radius, soaked)) if (o !== e && n < C.max && root(o, T(V.rootTime))) n++;
      break;
    }
    case 'mud':
    case 'magma': {
      const C = X[id];
      const volcano = id === 'magma' && b.skills.stoneVolcano > 0;
      radius = R(C.radius * (volcano ? N.cards.volcanoRadius : 1));
      const time = T(C.time * (volcano ? N.cards.volcanoTime : 1));
      const dps = id === 'magma' ? times(damage, P(X.magma.burn)) : 0;
      groundOf(b).pools.push({ kind: id, x: e.x, y: e.y, radius, time, dps });
      break;
    }
    case 'sandstorm': {
      radius = R(X.sandstorm.radius);
      for (const o of around(b, e, radius)) k2Of(o).blind = Math.max(o.k2!.blind, T(X.sandstorm.blind));
      break;
    }
    case 'eclipse': {
      const C = X.eclipse;
      radius = R(C.radius);
      const hit = times(damage, P(C.damage));
      for (const o of around(b, e, radius)) {
        harm(b, o, o === e ? hit : times(hit, splash(o)), by);
        const boss = isBoss(o.kind) && b.skills.umbraTwilight <= 0;
        const time = boss ? T(C.bossBlind) : T(b.skills.umbraTwilight > 0 && isBoss(o.kind) ? C.twilightStop : C.blind);
        const k = k2Of(o);
        k.blind = Math.max(k.blind, time);
        k.stun = Math.max(k.stun, time);
      }
      break;
    }
    case 'blight':
      // passed on when it dies (ground.ts): counted then
      k2Of(e).blight = true;
      return;
    case 'resonance':
      harm(b, e, times(damage, P(BALANCE.reactions.resonance.damage)), by);
      break;
    default:
      // batch 2's (react2.ts); the old pairs are reactions.ts's
      radius = setOff2(b, e, id, by, damage);
      if (radius < 0) return;
  }
  b.reactions[id]++;
  b.events.push({ type: 'reaction', id, x: e.x / FP, y: e.y / FP, radius: radius / FP });
}

/** The blight's part when a blighted one dies with its poison: passed to those around (no stacking). */
export function blight(b: Battle, e: Enemy): void {
  if (!e.k2?.blight || e.poisonTime <= 0) return;
  const radius = toFp(Math.round(X.blight.radius * reactionPower(b, 'blight').reach));
  for (const o of b.enemies) {
    if (o === e || o.hp <= 0 || o.under || !within(o, e.x, e.y, radius)) continue;
    o.poisonDps = Math.max(o.poisonDps, e.poisonDps);
    o.poisonTime = Math.max(o.poisonTime, e.poisonTime);
  }
  b.reactions.blight++;
  b.events.push({ type: 'reaction', id: 'blight', x: e.x / FP, y: e.y / FP, radius: radius / FP });
}
