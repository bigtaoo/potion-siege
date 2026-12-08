// How hard a hit and a kill land, by tier: a small spark on every hit; on a kill a flash and the
// enemy's gears and screws flying; an elite's adds a shock ring, a boss's a big blast, two rings
// and its parts everywhere. Flat fills with the palette's line round them, no blend modes; the
// pieces thin out on a lower quality level (impactTier), the flashes and rings stay.

import type { Graphics } from 'pixi.js';
import { gearBurst } from '../effects';
import { P } from '../kit/palette';
import { killBits, sparkBits } from './fxBits';
import { CRIT, POP_SIZE } from './floaterPop';
import type { Floaters } from './floaters';
import type { FxLayer } from './fxLayer';
import { particles } from './impactTier';
import type { ShotAt } from './shots';

export type KillTier = 'plain' | 'elite' | 'boss';

/** Seconds each part lasts. */
export const SPARK_TIME = 0.12;
export const FLASH_TIME = 0.14;
export const RING_TIME = 0.35;
export const BLAST_TIME = 0.7;
/** How long a kill's pieces fly, by tier. */
export const PIECES_TIME: Record<KillTier, number> = { plain: 0.6, elite: 0.7, boss: 1.1 };
/** Pieces at full quality, by tier. */
export const PIECES: Record<KillTier, number> = { plain: 5, elite: 7, boss: 14 };

const SPARK = 0xfff6c8;
const BLAST: readonly number[] = [0xff6a1f, 0xffb020, P.cream];

/** A four-point spark at (x, y), `r` long, shrinking as `life` runs 1→0. */
export function spark(g: Graphics, x: number, y: number, r: number, life: number): void {
  const d = r * (0.5 + 0.5 * life);
  const w = d * 0.28;
  const pts = [x, y - d, x + w, y - w, x + d, y, x + w, y + w, x, y + d, x - w, y + w, x - d, y, x - w, y - w];
  g.poly(pts).fill({ color: SPARK, alpha: life }).stroke({ width: 2.5, color: P.line, alpha: life, join: 'bevel' });
}

/** A ring thrown out from (x, y) to `r`: a brass band edged in line. `p` 0..1 over its life. */
export function shockRing(g: Graphics, x: number, y: number, r: number, p: number, width = 10): void {
  const a = 1 - p;
  const rr = r * (0.25 + 0.75 * (1 - (1 - p) * (1 - p)));
  const w = width * (1 - p * 0.6);
  g.circle(x, y, rr).stroke({ width: w + 5, color: P.line, alpha: a }).stroke({ width: w, color: P.brassLight, alpha: a });
}

/** A spiky blast at (x, y), `r` across at its height: three flat layers, the outer one edged. */
export function blast(g: Graphics, x: number, y: number, r: number, p: number): void {
  const a = p < 0.5 ? 1 : (1 - p) * 2;
  const grow = 0.45 + 0.55 * Math.min(1, p * 3);
  for (let layer = 0; layer < 3; layer++) {
    const lr = r * grow * (1 - layer * 0.28);
    const pts: number[] = [];
    for (let i = 0; i < 20; i++) {
      const ang = (i * Math.PI) / 10 + layer * 0.4;
      const d = i % 2 ? lr * 0.68 : lr;
      pts.push(x + Math.cos(ang) * d, y + Math.sin(ang) * d);
    }
    g.poly(pts).fill({ color: BLAST[layer], alpha: a });
    if (layer === 0) g.poly(pts).stroke({ width: 6, color: P.line, alpha: a, join: 'bevel' });
  }
}

/** The small spark of a hit landing; none on the saver quality level. */
export function hitSpark(fx: FxLayer, x: number, y: number): void {
  if (!particles(1)) return;
  if (fx.bits.ready) sparkBits(fx.bits, x, y);
  else fx.effect(SPARK_TIME, (g, life) => spark(g, x, y, 16, life));
}

/** A shot landed at `at`: its spark, and what it dealt, gold and bouncing, when it was a crit. */
export function shotLanded(fx: FxLayer, floaters: Floaters, at: ShotAt): void {
  hitSpark(fx, at.x, at.y);
  if (at.crit > 0) floaters.show(`-${at.crit}`, at.x, at.y - 40, CRIT, POP_SIZE, true);
}

/** A kill at (x, y), as loud as its tier. */
export function killBurst(fx: FxLayer, x: number, y: number, tier: KillTier): void {
  const boss = tier === 'boss';
  const k = boss ? 2.4 : tier === 'elite' ? 1.4 : 1;
  fx.paint(FLASH_TIME, (lv, life) => lv.disc(x, y - 20, 46 * k * (1.3 - life * 0.3), P.cream, life * 0.85));
  const n = particles(PIECES[tier]);
  if (fx.bits.ready) killBits(fx.bits, x, y, tier, n, PIECES_TIME[tier]);
  else fx.effect(PIECES_TIME[tier], (g, life) => gearBurst(g, x, y, boss, 1 - life, n));
  if (tier === 'plain') return;
  fx.effect(RING_TIME, (g, life) => shockRing(g, x, y - 20, 120 * k, 1 - life));
  if (!boss) return;
  fx.effect(BLAST_TIME, (g, life) => blast(g, x, y - 40, 170, 1 - life));
  fx.effect(RING_TIME * 1.6, (g, life) => shockRing(g, x, y - 30, 420, 1 - life, 14));
  // a second spray of parts, the other way about, for the boss
  const m = particles(PIECES.boss - 4);
  if (fx.bits.ready) killBits(fx.bits, x + 30, y - 60, 'boss', m, PIECES_TIME.boss * 0.9);
  else fx.effect(PIECES_TIME.boss * 0.9, (g, life) => gearBurst(g, x + 30, y - 60, true, 1 - life, m));
}
