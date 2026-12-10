// Amber (ref/design/s18-units-batch2.md, 二): a weak throw that leaves resin on its target, and an
// aura that quickens the potions beside it (up, down, left, right; the diagonals too with the wide
// talent). Several ambers beside the same potion: the largest counts, they never add up, and amber
// quickens no amber. The heart card's +10% damage beside it is folded into the aura as as many more
// shots; the resonance talent makes the reactions those beside it set off stronger (reactionPower.ts).
// Its seal (the rare card every 5th throw, the talent every 6th) holds the target still a moment.

import type { Battle } from '../battle';
import { discharge, harm } from '../damage';
import { FP, ticks } from '../math/fixed';
import { react } from '../reactions';
import { onField, type TargetPick } from '../targetPick';
import { BALANCE, isBoss, type Enemy, type Hero, type HeroKind, type Projectile } from '../types';
import { k2Of, N, perk, talent } from './state';

const H = N.heroes.amber;
const C = N.cards;
const T = N.talents;

/** The slots beside `slot`: the four sides, and with `wide` the four corners. */
export function besides(slot: number, wide: boolean): number[] {
  const { cols, rows } = BALANCE.grid;
  const c = slot % cols;
  const r = Math.floor(slot / cols);
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if ((!dr && !dc) || (!wide && dr && dc)) continue;
      const cc = c + dc;
      const rr = r + dr;
      if (cc >= 0 && cc < cols && rr >= 0 && rr < rows) out.push(rr * cols + cc);
    }
  }
  return out;
}

/** How much shorter an amber of `star` makes its neighbours' interval, as a fraction. */
export function auraOf(b: Battle, star: number): number {
  const level = Math.max(1, b.setup.heroLevels?.amber ?? 1);
  return (
    H.aura[Math.min(H.aura.length, star) - 1] +
    H.auraLevel * (level - 1) +
    C.auraPlus * b.skills.amberAura +
    N.perks.amberPlus * perk(b, 'amber') +
    (talent(b, 'amber', 0, 1) ? T.thickAura : 0)
  );
}

/** Each tick: every slot's interval in permille under the ambers beside it, and the reactions the
 *  resonance talent strengthens. Nothing kept when no amber stands. */
export function aura(b: Battle): void {
  const g = b.k2!;
  const ambers = b.slots.filter((h): h is Hero => !!h && h.kind === 'amber');
  if (!ambers.length) {
    g.aura = undefined;
    g.tune = undefined;
    return;
  }
  const best: number[] = [];
  const wide = talent(b, 'amber', 0, 0);
  for (const a of ambers) {
    const cut = auraOf(b, a.star);
    for (const s of besides(a.slot, wide)) best[s] = Math.max(best[s] ?? 0, cut);
  }
  const heart = b.skills.amberHeart > 0 ? 1 + C.heart : 1;
  const out: number[] = [];
  let tune: Partial<Record<HeroKind, number>> | undefined;
  for (const h of b.slots) {
    if (!h || h.kind === 'amber' || !best[h.slot]) continue;
    out[h.slot] = Math.round((1000 * (1 - best[h.slot])) / heart);
    if (talent(b, 'amber', 1, 0)) (tune ??= {})[h.kind] = 1 + T.tune;
  }
  g.aura = out;
  g.tune = tune;
}

/** Whom an amber throws at: what the strongest potion beside it last threw at, else the front. */
export function amberPick(t: TargetPick, b: Battle): Enemy {
  let lead: Hero | undefined;
  for (const a of b.slots) {
    if (!a || a.kind !== 'amber') continue;
    for (const s of besides(a.slot, talent(b, 'amber', 0, 0))) {
      const h = b.slots[s];
      if (h && h.kind !== 'amber' && (!lead || h.star > lead.star)) lead = h;
    }
  }
  if (lead) {
    for (let i = b.projectiles.length - 1; i >= 0; i--) {
      const p = b.projectiles[i];
      if (p.kind !== lead.kind) continue;
      const e = b.enemies.find((o) => o.id === p.targetId);
      if (e && onField(e)) return e;
      break;
    }
  }
  return t.front[0];
}

/** Whether the `n`th throw of an amber seals its target, and for how long (seconds, a normal one). */
export function sealOf(b: Battle, n: number): number {
  if (talent(b, 'amber', 1, 1) && n % T.sealEvery === 0) return T.sealTime;
  if (b.skills.amberSeal > 0 && n % C.sealEvery === 0) return C.sealTime;
  return 0;
}

/** An amber's throw lands: the hit, the resin, the seal its projectile carries (Projectile.k2, in ticks). */
export function resin(b: Battle, p: Projectile, e: Enemy | null): void {
  if (!e) {
    b.wasted.amber += p.damage;
    return;
  }
  harm(b, e, p.damage, 'amber');
  discharge(b, e);
  react(b, e, 'amber', p.damage);
  b.events.push({ type: 'hit', kind: 'amber', x: e.x / FP, y: e.y / FP, radius: e.radius / FP });
  if (e.hp <= 0) return;
  const k = k2Of(e);
  k.resin = Math.max(k.resin ?? 0, ticks(H.resinTime));
  if (!p.k2 || isBoss(e.kind)) return;
  const hold = e.elite ? Math.min(p.k2, ticks(C.sealElite)) : p.k2;
  k.stun = Math.max(k.stun, hold);
}
