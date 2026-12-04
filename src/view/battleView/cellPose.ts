// How the figures of the cell being drawn stand this frame: one FigureAnim filled in for each
// figure as drawCell asks for it, and one function to ask with, instead of a new closure and a new
// object for every figure of every cell every frame. drawCell is done with a figure's anim before
// it asks for the next one, so the one object serves them all.

import type { FigureAnim } from './figures';
import type { CellAnim } from './heroCells';

export class CellPose {
  private cell: CellAnim | null = null;
  /** Figures in the cell, and what they all share this frame. */
  private n = 1;
  private wind = 0;
  private bt = 0;
  private now = 0;
  private daze: number | undefined = undefined;
  private squash: number | undefined = undefined;
  private fear = 0;
  private won = false;
  private readonly out: FigureAnim = { wind: 0, since: Infinity, pop: Infinity };

  /** The anim of figure `i` of the cell `set` last named. */
  readonly of = (i: number): FigureAnim => {
    const cell = this.cell!;
    const n = this.n;
    const a = this.out;
    a.wind = i === cell.shots % n ? this.wind : 0;
    a.since = cell.shots > 0 && i === (cell.shots - 1) % n ? this.bt - cell.lastShot : Infinity;
    a.pop = this.now - cell.born;
    a.fused = cell.fused;
    a.aim = cell.aim;
    a.spin = this.daze !== undefined ? this.daze + i * 0.03 : undefined;
    a.squash = this.squash;
    a.fear = this.fear;
    a.won = this.won;
    return a;
  };

  /** The cell `cell` of `n` figures, at view time `now` and battle time `bt`: the one that throws
   *  next winds up by `wind`, all sway by `daze` and squash by `squash` (when given). */
  set(cell: CellAnim, n: number, wind: number, bt: number, now: number, daze: number | undefined, squash: number | undefined, fear: number, won: boolean): (i: number) => FigureAnim {
    this.cell = cell;
    this.n = n;
    this.wind = wind;
    this.bt = bt;
    this.now = now;
    this.daze = daze;
    this.squash = squash;
    this.fear = fear;
    this.won = won;
    return this.of;
  }
}
