// The ground at the commander's feet: its chalk summoning circle, the golden glow behind it while
// it is charged, and its shadow, in that order. The circle and the shadow stay put, so they are
// drawn again only when the commander moves (a field turned on its side); the glow pulses.

import { Graphics } from 'pixi.js';
import { COLORS } from '../ui';
import { drawUpright, isLand } from '../landView';
import { heroShadow } from '../shapes';
import { summonCircle } from '../stone';
import { DrawnFrom, bit } from './redraw';

export class CommanderFloor {
  readonly circle = new Graphics();
  readonly glow = new Graphics();
  readonly shadow = new Graphics();
  private readonly placed = new DrawnFrom();
  private glowing = false;

  /** The circle at the commander's feet (x, y), and its shadow there if `shadow` (it has art). */
  ground(x: number, y: number, shadow: boolean, height: number): void {
    if (!this.placed.changed(x, y, bit(shadow), bit(isLand()), height)) return;
    const c = this.circle.clear();
    drawUpright(c, x, y, (ox, oy) => summonCircle(c, ox, oy, 124, 30));
    this.shadow.clear();
    if (shadow) heroShadow(this.shadow, x, y, height * 0.6);
  }

  /** The charged glow behind the commander about (x, y), pulsing at `t`; none if `at` is null. */
  glowAt(at: { x: number; y: number } | null, t: number): void {
    const g = this.glow;
    if (!at) {
      if (this.glowing) g.clear();
      this.glowing = false;
      return;
    }
    this.glowing = true;
    const p = 0.5 + 0.5 * Math.sin(t * 6);
    g.clear();
    drawUpright(g, at.x, at.y, (ox, oy) => g.ellipse(ox, oy, 95 + p * 14, 125 + p * 14).fill({ color: COLORS.gold, alpha: 0.18 + p * 0.17 }));
  }
}
