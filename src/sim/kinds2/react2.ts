// Batch 2's reactions (ref/design/s18-units-batch2.md, 三), either potion first; react.ts finds
// them and keeps the cooldown, the elements used up and the count:
//   amber + lightning  static         the bolt jumps on from the resin: two more, not weaker
//   amber + light      gild           gilded a while (no boss, no elite): its kill gold doubled
//   comet + fire       meteor         the burning dust breaks into three small meteors around it
//   comet + light      constellation  the beam runs along the dust: every dusted one around is hit
//   charm + umbra      heartbreak     the hexed charmed one bursts when its charm ends
//   charm + wind       waltz          the wind spins the charmed one: all around pushed back

import type { Battle } from '../battle';
import { harm } from '../damage';
import { FP, pm, ticks, times, toFp } from '../math/fixed';
import { reactionPower } from '../reactionPower';
import { nearest, within } from '../targets';
import { BALANCE, isBoss, type Enemy, type HeroKind, type ReactionId } from '../types';
import { k2Of, N } from './state';

const X = N.reactions;
const C = N.cards;

/** Where the meteors fall around the one that set them off, in permille of the spread. */
const DROPS: readonly [number, number][] = [
  [0, -700],
  [-606, 350],
  [606, 350],
];

/** Batch 2's reaction of two elements joined in sorted order with '+', or null. */
export function pair2(pair: string): ReactionId | null {
  switch (pair) {
    case 'lightning+resin':
      return 'static';
    case 'light+resin':
      return 'gild';
    case 'dust+fire':
      return 'meteor';
    case 'dust+light':
      return 'constellation';
    case 'charm+hex':
      return 'heartbreak';
    case 'charm+wind':
      return 'waltz';
  }
  return null;
}

/** Whether `id` goes off whatever the cooldown: the star chart's constellation. */
export const free2 = (b: Battle, id: ReactionId): boolean => id === 'constellation' && b.skills.cometChart > 0;

/** Sets off batch 2's `id`: its radius (FP) for the event, or -1 when it counts later (the heartbreak
 *  waiting for the charm to end) or is not batch 2's. */
export function setOff2(b: Battle, e: Enemy, id: ReactionId, by: HeroKind, damage: number): number {
  const { power, reach } = reactionPower(b, id, by);
  const P = (x: number) => pm(x * power);
  const R = (x: number) => toFp(Math.round(x * reach));
  switch (id) {
    case 'static': {
      const jumps = b.skills.amberElektron > 0 ? C.elektron : X.static.jumps;
      const hit = times(damage, P(X.static.damage));
      const range = toFp(BALANCE.heroes.lightning.chainRange);
      const skip = new Set([e.id]);
      const points = [{ x: e.x / FP, y: e.y / FP }];
      let cur: Enemy | undefined = e;
      for (let i = 0; i < jumps && (cur = nearest(b, cur, range, skip)); i++) {
        harm(b, cur, hit, by);
        skip.add(cur.id);
        points.push({ x: cur.x / FP, y: cur.y / FP });
      }
      b.events.push({ type: 'chain', points });
      return 0;
    }
    case 'gild':
      if (!e.elite && !isBoss(e.kind)) k2Of(e).gild = ticks(X.gild.time * power);
      return 0;
    case 'meteor': {
      const radius = R(X.meteor.radius);
      const spread = R(X.meteor.spread);
      const hit = times(damage, P(X.meteor.damage));
      for (const [dx, dy] of DROPS) {
        const x = e.x + times(spread, dx);
        const y = e.y + times(spread, dy);
        for (const o of b.enemies) if (o.hp > 0 && within(o, x, y, radius)) harm(b, o, hit, by);
        b.events.push({ type: 'hit', kind: 'comet', x: x / FP, y: y / FP, radius: radius / FP });
      }
      return spread + radius;
    }
    case 'constellation': {
      const radius = R(X.constellation.radius);
      const max = b.skills.cometChart > 0 ? C.chartMax : X.constellation.max;
      const hit = times(damage, P(X.constellation.damage));
      let n = 0;
      for (const o of b.enemies) {
        if (n >= max) break;
        if (o.hp <= 0 || (o !== e && !(o.k2?.dust ?? 0)) || !within(o, e.x, e.y, radius)) continue;
        harm(b, o, hit, by);
        n++;
      }
      return radius;
    }
    case 'heartbreak': {
      const k = k2Of(e);
      const hit = times(damage, P(X.heartbreak.damage));
      if ((k.charm ?? 0) > 0) {
        // it waits for the charm to end (charm.ts), and counts then
        k.heart = Math.max(k.heart ?? 0, hit);
        return -1;
      }
      k.heart = hit;
      heartburst(b, e);
      return -1;
    }
    case 'waltz': {
      const radius = R(X.waltz.radius);
      const push = toFp(X.waltz.push);
      for (const o of b.enemies) if (o.hp > 0 && !isBoss(o.kind) && (o === e || within(o, e.x, e.y, radius))) o.y -= push;
      return radius;
    }
    default:
      // the rest are react.ts's
      return -1;
  }
}

/** The heartbreak's burst: the hexed charmed one takes what it saved, all around half of it. */
export function heartburst(b: Battle, e: Enemy): void {
  const k = e.k2!;
  const hit = k.heart ?? 0;
  k.heart = 0;
  const radius = toFp(Math.round(X.heartbreak.radius * reactionPower(b, 'heartbreak').reach));
  if (e.hp > 0) harm(b, e, hit, 'charm');
  const half = times(hit, pm(X.heartbreak.splash));
  for (const o of b.enemies) if (o !== e && o.hp > 0 && within(o, e.x, e.y, radius)) harm(b, o, half, 'charm');
  b.reactions.heartbreak++;
  b.events.push({ type: 'reaction', id: 'heartbreak', x: e.x / FP, y: e.y / FP, radius: radius / FP });
}
