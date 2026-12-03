// The look of the battle's numbers (visual-polish-plan §1.3): the dark line round them and a
// 2-unit shadow down and to the right, away from the light; on a change they bump to 1.15x and
// settle in 120 ms.

import type { TextStyleOptions } from 'pixi.js';
import { P } from './palette';

/** The bump a number gives as it changes: this much bigger at once, back over BUMP_TIME seconds. */
export const NUMBER_BUMP = 0.15;
export const BUMP_TIME = 0.12;

/** A number's outline and shadow at font `size`, to spread into a label's style. */
export function numeral(size: number): TextStyleOptions {
  return {
    stroke: { color: P.line, width: Math.max(4, size / 8), join: 'round' },
    dropShadow: { color: P.shade, alpha: 0.6, distance: 2, angle: Math.PI / 4, blur: 0 },
  };
}

/** Counts a bump down: `kick` on a change, `step` each frame for the scale to multiply by. */
export class Bump {
  private left = 0;

  kick(): void {
    this.left = BUMP_TIME;
  }

  /** Whether it is still settling (the caller only needs to rescale while it is). */
  get moving(): boolean {
    return this.left > 0;
  }

  step(dt: number): number {
    this.left = Math.max(0, this.left - dt);
    return this.at;
  }

  /** The scale it gives now, 1 once settled: what to divide a bumped size by for its size at rest. */
  get at(): number {
    return 1 + (NUMBER_BUMP * this.left) / BUMP_TIME;
  }
}
