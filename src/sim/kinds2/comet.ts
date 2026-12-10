// The comet (ref/design/s18-units-batch2.md, 二): a slow shell, a second in the air, that lands
// where its target was when thrown and hits everything around that spot, flyers too, leaving star
// dust on them. It never looks to the wall: a mortar it can reach first, else the thickest crowd on
// the ground in the back half of the road. The twin card drops a second shell beside every 4th, the
// twin-star talent a second one on the next crowd, the crater card leaves a pit that slows, the
// falling-star talent gives the commander charge for a shell that kills three or more.

import type { Battle } from '../battle';
import { discharge, harm } from '../damage';
import { K } from '../field';
import { dist, FP, ticks, toFp } from '../math/fixed';
import { react } from '../reactions';
import { shoot } from '../shots';
import { onField, type TargetPick } from '../targetPick';
import { within } from '../targets';
import { BALANCE, type Enemy, type Hero, type Projectile } from '../types';
import { groundOf, k2Of, N, perk, talent } from './state';

const H = N.heroes.comet;
const C = N.cards;
const T = N.talents;

/** How far beside the first the twin card's second shell lands (FP). */
const TWIN_OFFSET = toFp(50);

/** Where a shell hits (FP): the cards' and talents' reach on top of its own. */
export function cometRadius(b: Battle): number {
  return toFp(H.radius * (1 + C.reach * b.skills.cometReach + (talent(b, 'comet', 0, 0) ? T.farFall : 0)));
}

/** Ticks a shell is in the air: shorter with the perk. */
export function flight(b: Battle): number {
  return Math.max(1, ticks(H.flight - N.perks.cometPlus * perk(b, 'comet')));
}

/** Throws the `n`th shell of comet `h` at `target`, and the twin's and the twin star's with it. */
export function throwComets(b: Battle, h: Hero, n: number, target: Enemy, base: number, x: number, y: number): void {
  const at: [Enemy, number][] = [[target, 0]];
  if (b.skills.cometTwin > 0 && n % C.twinEvery === 0) at.push([target, TWIN_OFFSET]);
  if (talent(b, 'comet', 1, 0) && n % T.twinStarEvery === 0) {
    const next = crowd(b, b.enemies, cometRadius(b), target);
    if (next) at.push([next, 0]);
  }
  const time = flight(b);
  for (const [e, off] of at) {
    b.events.push({ type: 'shot', slot: h.slot, projectile: b.nextId });
    const tx = e.x + off;
    shoot(b, 'comet', h.star, x, y, e, base, { speed: Math.max(1, Math.ceil(dist(tx - x, e.y - y) / time)) });
    // it lands where it was thrown, not after its target (shots.ts)
    b.projectiles[b.projectiles.length - 1].tx = tx;
  }
}

/** A shell lands: all around the spot hit and dusted, the crater left, the charge for a big one. */
export function blast(b: Battle, p: Projectile): void {
  const radius = cometRadius(b);
  const dust = ticks(H.dustTime + (talent(b, 'comet', 0, 1) ? T.longDust : 0));
  let n = 0;
  let kills = 0;
  for (const e of b.enemies) {
    if (e.hp <= 0 || !within(e, p.tx, p.ty, radius)) continue;
    harm(b, e, p.damage, 'comet');
    discharge(b, e);
    react(b, e, 'comet', p.damage);
    n++;
    if (e.hp <= 0) kills++;
    else k2Of(e).dust = Math.max(e.k2!.dust ?? 0, dust);
  }
  if (n === 0) b.wasted.comet += p.damage;
  if (b.skills.cometCrater > 0) groundOf(b).pools.push({ kind: 'crater', x: p.tx, y: p.ty, radius, time: ticks(C.craterTime), dps: 0 });
  if (kills >= T.fallKills && talent(b, 'comet', 1, 1)) b.charge = Math.min(BALANCE.commander.charge, b.charge + T.fallCharge);
  b.events.push({ type: 'hit', kind: 'comet', x: p.tx / FP, y: p.ty / FP, radius: radius / FP });
}

/** Whom a comet throws at: a mortar first, else the thickest crowd on the ground at the back. */
export function cometPick(t: TargetPick, b: Battle): Enemy {
  const mortar = t.front.find((e) => e.kind === 'mortar' && onField(e));
  if (mortar) return mortar;
  return crowd(b, t.front, cometRadius(b)) ?? t.front[0];
}

/** The ground enemy among `from` with the most others within `radius` of it, those in the back half
 *  of the road first; none within `radius` of `away` (the twin star's other crowd). */
export function crowd(b: Battle, from: readonly Enemy[], radius: number, away?: Enemy): Enemy | undefined {
  let best: Enemy | undefined;
  let most = -1;
  for (const e of from) {
    if (e.hp <= 0 || e.kind === 'flyer' || !onField(e)) continue;
    if (away && (e === away || within(e, away.x, away.y, radius))) continue;
    let n = e.y * 2 < K.top + b.wallFront(e.x) ? 1000 : 0;
    for (const o of b.enemies) if (o !== e && o.hp > 0 && o.kind !== 'flyer' && within(o, e.x, e.y, radius)) n++;
    if (n > most) {
      best = e;
      most = n;
    }
  }
  return best;
}
