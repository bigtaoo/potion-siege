// The charm (ref/design/s18-units-batch2.md, 二): a plain soldier it hits turns round for a while
// and walks back up the road (60% of its pace), biting no wall; whoever it walks into is held up
// and hurt (three times its bite a second). An elite only stops a moment, a boss not at all; each
// enemy is charmed once in its life, and no more than three at a time. Its cards: longer, two at
// once every 5th throw, a charmed brute that shoves; its talents: longer, elites charmed too, the
// bump twice as hard, the charm passing on when the charmed one dies. The heartbreak it waits for
// (charm on hex) bursts when the charm ends (react2.ts).

import type { Battle } from '../battle';
import { discharge, harm } from '../damage';
import { K } from '../field';
import { dist2, FP, pm, ticks, times, toFp } from '../math/fixed';
import { react } from '../reactions';
import { onField, type TargetPick } from '../targetPick';
import { isBoss, type Enemy, type Projectile } from '../types';
import { heartburst } from './react2';
import { k2Of, N, perk, talent } from './state';

const H = N.heroes.charm;
const C = N.cards;
const T = N.talents;
/** Projectile.k2 of a throw that charms two (the crowd card). */
export const CROWD = 1;

export const charmed = (e: Enemy): boolean => (e.k2?.charm ?? 0) > 0;

/** How many may be charmed at once: three, four with the perk. */
export function charmMax(b: Battle): number {
  return H.max + Math.floor(N.perks.charmPlus * perk(b, 'charm'));
}

/** A plain soldier: no boss, no elite. */
const plain = (e: Enemy): boolean => !isBoss(e.kind) && !e.elite;

/** Charms `e` if it can be (seconds `time`), or stops an elite a moment; false when it did neither. */
export function bewitch(b: Battle, e: Enemy, time = charmTime(b)): boolean {
  if (e.hp <= 0 || isBoss(e.kind)) return false;
  const k = k2Of(e);
  const room = b.enemies.filter((o) => o.hp > 0 && charmed(o)).length < charmMax(b);
  if (e.elite) {
    if (talent(b, 'charm', 0, 1) && !k.once && room) return charm(e, ticks(T.eliteCharm));
    k.stun = Math.max(k.stun, ticks(H.eliteStop));
    return true;
  }
  return !k.once && room && charm(e, ticks(time));
}

function charm(e: Enemy, time: number): boolean {
  const k = e.k2!;
  k.charm = time;
  k.once = true;
  e.atWall = false;
  return true;
}

export function charmTime(b: Battle): number {
  return H.charmTime + C.charmTime * b.skills.charmTime + (talent(b, 'charm', 0, 0) ? T.longCharm : 0);
}

/** A charm's throw lands: the hit, the charm (two with the crowd card), then any reaction. */
export function enchant(b: Battle, p: Projectile, e: Enemy | null): void {
  if (!e) {
    b.wasted.charm += p.damage;
    return;
  }
  harm(b, e, p.damage, 'charm');
  discharge(b, e);
  if (bewitch(b, e) && p.k2 === CROWD) {
    const next = nearestPlain(b, e);
    if (next) bewitch(b, next);
  }
  react(b, e, 'charm', p.damage);
  b.events.push({ type: 'hit', kind: 'charm', x: e.x / FP, y: e.y / FP, radius: e.radius / FP });
}

/** The nearest plain soldier to `e` never charmed. */
function nearestPlain(b: Battle, e: Enemy): Enemy | undefined {
  let best: Enemy | undefined;
  let bestD = Infinity;
  for (const o of b.enemies) {
    if (o === e || o.hp <= 0 || !plain(o) || o.k2?.once || !onField(o)) continue;
    const d = dist2(o.x - e.x, o.y - e.y);
    if (d < bestD) {
      best = o;
      bestD = d;
    }
  }
  return best;
}

/** One tick of a charmed one: it walks back up the road; the heartbreak when the charm ends. */
export function charmTick(b: Battle, e: Enemy): void {
  const k = e.k2!;
  e.atWall = false;
  e.y = Math.max(K.top - e.radius, e.y - times(e.speed, pm(H.back)));
  if (--k.charm! <= 0 && k.heart) heartburst(b, e);
}

/** Before the enemies move: whoever a charmed one walks into is held up this tick and hurt (a boss
 *  only hurt); a charmed brute with its card shoves them back as they meet. */
export function bump(b: Battle): void {
  const fond = talent(b, 'charm', 1, 0) ? T.fondBump : 1;
  for (const c of b.enemies) {
    if (c.hp <= 0 || !charmed(c) || c.kind === 'flyer') continue;
    const hurt = times(times(K.wallDps[c.kind], c.heft), pm(H.bump * fond));
    const shove = c.kind === 'brute' && b.skills.charmBrute > 0;
    for (const o of b.enemies) {
      if (o === c || o.hp <= 0 || o.under || o.kind === 'flyer' || charmed(o)) continue;
      const r = c.radius + o.radius;
      if (dist2(o.x - c.x, o.y - c.y) > r * r) continue;
      harm(b, o, hurt, 'charm', true);
      if (isBoss(o.kind)) continue;
      const k = k2Of(o);
      if (shove && !k.hold) o.y -= toFp(C.brutePush);
      k.hold = 2;
    }
  }
}

/** The charm's talent: a charmed one dies and its charm jumps to the nearest plain one, once. */
export function passOn(b: Battle, e: Enemy): void {
  if (!charmed(e) || e.k2!.jumped || !talent(b, 'charm', 1, 1)) return;
  const next = nearestPlain(b, e);
  if (next && bewitch(b, next)) next.k2!.jumped = true;
}

/** Whom a charm throws at: of the front few plain soldiers never charmed, the one with the most hp
 *  (a brute turned round ploughs into the rest); none, the front one. */
export function charmPick(t: TargetPick): Enemy {
  let best: Enemy | undefined;
  let seen = 0;
  for (const e of t.front) {
    if (!onField(e) || !plain(e) || e.k2?.once || t.taken('charm', e)) continue;
    if (!best || e.hp > best.hp) best = e;
    if (++seen >= H.look) break;
  }
  return t.claim('charm', best);
}
