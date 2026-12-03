// The battle's weight on the screen: the shake, the hitstop (the battle's clock held a few
// frames on a big hit) and the slow-mo after a boss falls. All of it is the view's: the battle
// still runs its fixed ticks, the app only feeds them slower or not at all for a moment (`warp`),
// so a replay plays out the same.

/** The most the screen moves, in design units, and how long a shake lasts. */
export const SHAKE_MAX = 6;
export const SHAKE_TIME = 0.2;
/** Seconds the battle's clock holds: a boss's fatal hit, a max-star merge, a bomb landing. */
export const HITSTOP = { boss: 0.07, merge: 0.05, bomb: 0.04 } as const;
/** Seconds of slow-mo after a boss falls, and the battle's pace in it. */
export const SLOW_TIME = 0.4;
export const SLOW_PACE = 0.3;

export class Impact {
  private amp = 0;
  private left = 0;
  private stop = 0;
  private slow = 0;
  /** Where the screen is this frame, reused. */
  private readonly at = { x: 0, y: 0 };
  /** Whether the player turned the shake off or down (the shake setting, or `calm`): no shake,
   *  hitstop or slow-mo then. */
  still: () => boolean = () => false;

  clear(): void {
    this.amp = this.left = this.stop = this.slow = 0;
  }

  /** Shakes the screen by up to `amp` design units (at most SHAKE_MAX) for SHAKE_TIME. */
  shake(amp: number): void {
    if (this.still()) return;
    const now = this.left > 0 ? (this.amp * this.left) / SHAKE_TIME : 0;
    if (amp < now) return;
    this.amp = Math.min(SHAKE_MAX, amp);
    this.left = SHAKE_TIME;
  }

  /** Holds the battle's clock `s` seconds (40-70 ms); not with the shake turned off. */
  hitstop(s: number): void {
    if (this.still()) return;
    this.stop = Math.max(this.stop, Math.min(0.07, Math.max(0.04, s)));
  }

  /** Slows the battle for SLOW_TIME, after any hitstop; not with the shake turned off. */
  slowmo(): void {
    if (this.still()) return;
    this.slow = SLOW_TIME;
  }

  /** The battle's pace this frame: 0 in a hitstop, SLOW_PACE in a slow-mo, else 1. */
  get warp(): number {
    return this.stop > 0 ? 0 : this.slow > 0 ? SLOW_PACE : 1;
  }

  /** Ages it all by `dt` real seconds; returns the screen's offset this frame. `rand` 0..1. */
  update(dt: number, rand: () => number = Math.random): { x: number; y: number } {
    if (this.stop > 0) this.stop -= dt;
    else if (this.slow > 0) this.slow -= dt;
    this.left = Math.max(0, this.left - dt);
    const k = this.left > 0 && !this.still() ? (this.amp * this.left) / SHAKE_TIME : 0;
    this.at.x = k ? (rand() * 2 - 1) * k : 0;
    this.at.y = k ? (rand() * 2 - 1) * k : 0;
    return this.at;
  }
}
