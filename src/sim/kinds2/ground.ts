// The new potions over time: the mud and magma on the road, stone's aftershocks, the statuses on
// an enemy wearing off (a stunned or blinded one stands), and what passes on when one dies (the
// riptide's soak, the blight's poison). Batch 2's too: amber's aura worked out, the charmed ones'
// bumps and walk back, the comet's crater, the gild's gold and the charm passed on.

import type { Battle } from '../battle';
import { harm, slow } from '../damage';
import { TICK_RATE, toFp } from '../math/fixed';
import { within } from '../targets';
import { isBoss, type Enemy } from '../types';
import { aura } from './amber';
import { bump, charmTick, passOn } from './charm';
import { quake, soak } from './hits';
import { blight } from './react';
import { heartburst } from './react2';
import { N, soaked } from './state';

/** Once a tick before the enemies move. */
export function step(b: Battle): void {
  const g = b.k2!;
  aura(b);
  bump(b);
  for (const p of g.pools) {
    for (const e of b.enemies) {
      if (e.hp <= 0 || e.under || e.kind === 'flyer' || !within(e, p.x, p.y, p.radius)) continue;
      if (p.kind === 'magma') harm(b, e, Math.trunc(p.dps / TICK_RATE), 'stone', true);
      else slow(e, p.kind === 'mud' ? N.reactions.mud.slow : N.cards.craterSlow, 2);
    }
    p.time--;
  }
  if (g.pools.some((p) => p.time <= 0)) g.pools = g.pools.filter((p) => p.time > 0);
  if (!g.later.length) return;
  const now = g.later.filter((l) => l.at <= b.time);
  if (!now.length) return;
  g.later = g.later.filter((l) => l.at > b.time);
  for (const l of now) quake(b, l.x, l.y, l.radius, l.damage, l.targetId, false, false);
}

/** One tick of an enemy one of them touched: true when it stands this tick. */
export function tick(b: Battle, e: Enemy): boolean {
  const k = e.k2!;
  const stands = k.stun > 0 || !!k.hold || !!k.charm;
  if (k.charm) charmTick(b, e);
  if (k.hold) k.hold--;
  if (k.resin) k.resin--;
  if (k.gild) k.gild--;
  if (k.dust) k.dust--;
  if (k.soak) k.soak--;
  if (k.earth) k.earth--;
  if (k.hexTime && !--k.hexTime) k.hex = 0;
  if (k.stun) k.stun--;
  if (k.blind) k.blind--;
  if (k.tremor) k.tremor--;
  return stands;
}

export function died(b: Battle, e: Enemy): void {
  blight(b, e);
  if (e.k2!.gild && !e.elite && !isBoss(e.kind)) e.gold *= N.reactions.gild.gold;
  if (e.k2!.heart) heartburst(b, e);
  passOn(b, e);
  if (b.skills.tideRiptide <= 0 || !soaked(e)) return;
  for (const o of b.enemies) if (o !== e && o.hp > 0 && !o.under && within(o, e.x, e.y, toFp(N.cards.riptide))) soak(b, o);
}
