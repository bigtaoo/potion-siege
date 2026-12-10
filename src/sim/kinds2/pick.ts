// Whom the new potions throw at, once the danger at the wall is looked at (targetPick.ts):
//  tide   the thickest crowd still dry: a wave soaks the most new ones there
//  stone  the front crowd, and a mole digging under it first: the quake throws it up
//  umbra  the weakest by share of its hp left, the closer to its finish the better; a boss only
//         when it is the last one standing
//  amber, comet, charm (batch 2): amber.ts, comet.ts, charm.ts

import type { Battle } from '../battle';
import type { Kind2 } from '../kinds2Hooks';
import { onField, type TargetPick } from '../targetPick';
import { within } from '../targets';
import { isBoss, type Enemy } from '../types';
import { amberPick } from './amber';
import { charmPick } from './charm';
import { cometPick } from './comet';
import { quakeRadius } from './hits';
import { N, soaked } from './state';
import { toFp } from '../math/fixed';

/** How many of the front ones stone looks over for its crowd. */
const STONE_LOOK = 6;

export function pick(t: TargetPick, b: Battle, kind: Kind2): Enemy {
  if (kind === 'amber') return amberPick(t, b);
  if (kind === 'comet') return cometPick(t, b);
  if (kind === 'charm') return charmPick(t);
  if (kind === 'tide') return t.claim(kind, driest(t, b));
  if (kind === 'stone') return frontCrowd(t, b);
  return t.claim(kind, weakest(t, kind));
}

function driest(t: TargetPick, b: Battle): Enemy | undefined {
  const radius = toFp(N.heroes.tide.radius * (1 + N.cards.reach * b.skills.tideReach));
  let best: Enemy | undefined;
  let most = 0;
  for (const e of t.front) {
    if (!onField(e) || t.taken('tide', e)) continue;
    let n = soaked(e) ? 0 : 1;
    for (const o of t.front) if (o !== e && !soaked(o) && within(o, e.x, e.y, radius)) n++;
    if (n > most) {
      best = e;
      most = n;
    }
  }
  return best;
}

function frontCrowd(t: TargetPick, b: Battle): Enemy {
  const radius = quakeRadius(b);
  let best = t.front[0];
  let most = -1;
  for (const e of t.front.slice(0, STONE_LOOK)) {
    if (!onField(e)) continue;
    let n = 0;
    for (const o of b.enemies) {
      if (o.hp <= 0 || !within(o, e.x, e.y, radius)) continue;
      // a mole under the road counts for a crowd of its own: up it comes
      n += o.under ? STONE_LOOK : 1;
    }
    if (n > most) {
      best = e;
      most = n;
    }
  }
  return best;
}

function weakest(t: TargetPick, kind: Kind2): Enemy | undefined {
  let best: Enemy | undefined;
  let boss: Enemy | undefined;
  for (const e of t.front) {
    if (!onField(e) || t.taken(kind, e)) continue;
    if (isBoss(e.kind)) boss ??= e;
    else if (!best || e.hp * best.maxHp < best.hp * e.maxHp) best = e;
  }
  return best ?? boss;
}
