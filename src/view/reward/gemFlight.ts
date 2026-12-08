// Crystals out of a point and into the purse: they burst out and ease to a stop, then arc into
// the purse in turn, the purse swelling a little as each lands and its count rolling up with
// them. Driven by the show's clock (never the wall clock), so a skip lands them all at once.

import { Container, Graphics } from 'pixi.js';
import { formatAmount } from '../../i18n';
import { gem } from '../ui';
import { easeOut, type PurseTarget } from './show';

/** Seconds of the burst, of each crystal's flight, and between one crystal's start and the next. */
export const BURST = 0.22;
export const FLIGHT = 0.5;
export const STAGGER = 0.05;

/** How many crystals fly for `gain`: one for each 15, 5 to 12. */
export function gemCount(gain: number): number {
  return Math.min(12, Math.max(5, Math.round(gain / 15)));
}

/** Seconds from the burst until the last crystal lands, for `n` crystals. */
export function flightLength(n: number): number {
  return BURST + FLIGHT + (n - 1) * STAGGER;
}

/** The count `p` of the way from `before` to `after` (easing out, so it slows as it lands). */
export function rolled(before: number, after: number, p: number): number {
  return Math.round(before + (after - before) * easeOut(Math.max(0, Math.min(1, p))));
}

interface Flyer {
  g: Graphics;
  dx: number;
  dy: number;
  delay: number;
}

export class GemFlight extends Container {
  private readonly gems: Flyer[];
  private readonly n: number;

  /** `gain` crystals' worth (5 to 12 gems) to `target`; with `fly` false (calm) they only show
   *  a moment where they burst and fade, and the count still rolls. */
  constructor(
    gain: number,
    private readonly target: PurseTarget | null,
    private readonly fly = true,
    r = 24,
  ) {
    super();
    this.eventMode = 'none';
    this.n = gemCount(gain);
    // spread by the golden angle: even round the point, and the same every time (the pictures)
    this.gems = Array.from({ length: this.n }, (_, i) => {
      const g = gem(new Graphics(), 0, 0, r);
      g.visible = false;
      this.addChild(g);
      const a = i * 2.39996 + 0.3;
      const d = 70 + ((i * 37) % 60);
      return { g, dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8, delay: i * STAGGER };
    });
  }

  /** Seconds from the burst until the last lands. */
  get length(): number {
    return flightLength(this.n);
  }

  /** Draws the crystals `t` seconds after the burst, out of `from` (in this container's units). */
  draw(t: number, from: { x: number; y: number }): void {
    const purse = this.target?.purse();
    const to = purse && !purse.destroyed ? this.toLocal(purse.getGlobalPosition()) : null;
    let landed = 0;
    let since = Infinity; // seconds since the latest crystal landed
    for (const p of this.gems) {
      const e = t - p.delay;
      p.g.visible = e >= 0;
      if (e < 0) continue;
      if (e < BURST || !this.fly || !to) {
        // out of the point, easing to a stop; calm or with no purse they fade there
        const k = easeOut(Math.min(1, e / BURST));
        p.g.position.set(from.x + p.dx * k, from.y + p.dy * k);
        p.g.scale.set(0.6 + 0.4 * k);
        p.g.rotation = this.fly ? k * 0.6 : 0;
        p.g.alpha = this.fly && to ? 1 : Math.max(0, 1 - Math.max(0, e - BURST) / FLIGHT);
        if (e >= BURST + FLIGHT) {
          p.g.visible = false;
          landed++;
        }
        continue;
      }
      const k = Math.min(1, (e - BURST) / FLIGHT);
      const q = k * k; // speeding up toward the purse
      const sx = from.x + p.dx;
      const sy = from.y + p.dy;
      // a curve through a point above the line, so the crystals arc rather than slide
      const cx = (sx + to.x) / 2 + p.dx * 0.5;
      const cy = Math.min(sy, to.y) - 160;
      p.g.position.set((1 - q) ** 2 * sx + 2 * (1 - q) * q * cx + q * q * to.x, (1 - q) ** 2 * sy + 2 * (1 - q) * q * cy + q * q * to.y);
      p.g.scale.set(1 - 0.35 * q);
      p.g.rotation = 0.6 + q * 2;
      p.g.alpha = 1;
      if (k >= 1) {
        p.g.visible = false;
        landed++;
        since = Math.min(since, e - BURST - FLIGHT);
      }
    }
    this.purse(landed, since, purse ?? null);
  }

  /** The count at its new amount and the purse at rest: the last frame, or a skip. */
  settle(): void {
    for (const p of this.gems) p.g.visible = false;
    const purse = this.target?.purse();
    if (purse && !purse.destroyed) purse.scale.set(1);
    this.write(this.target?.after);
  }

  private purse(landed: number, since: number, purse: Container | null): void {
    if (!this.target) return;
    const { before, after } = this.target;
    this.write(landed >= this.n ? after : rolled(before, after, landed / this.n));
    // the purse swells a little with each crystal and settles back
    if (purse && !purse.destroyed) purse.scale.set(1 + 0.14 * Math.max(0, 1 - since / 0.18));
  }

  private write(n: number | undefined): void {
    const count = this.target?.count();
    if (n !== undefined && count && !count.destroyed) count.text = formatAmount(n);
  }
}
