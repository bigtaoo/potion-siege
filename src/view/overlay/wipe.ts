// The cut between the home screen and the battle: the moment the screen changes, two dark
// workshop doors stand shut over it and slide apart, brass edged and riveted, showing the new
// one. Only drawn while they move; never takes a tap. Flat fills edged in the palette line.

import { Graphics } from 'pixi.js';
import { P } from '../kit/palette';

/** Seconds the doors take to slide open. */
export const WIPE_TIME = 0.38;
const DOOR = 0x2a1d14;
const RIVETS = 5;

export class Wipe extends Graphics {
  private age = WIPE_TIME;
  /** Whether the home screen showed last frame; null before the first frame (no doors on load). */
  private home: boolean | null = null;
  /** Whether the doors were drawn last frame, so they are cleared once and not every frame. */
  private drawn = false;

  constructor() {
    super();
    this.eventMode = 'none';
  }

  /** Whether the doors are moving (for the tests). */
  get moving(): boolean {
    return this.age < WIPE_TIME;
  }

  /** Moves on `dt` seconds on a `w` x `h` screen; `home`: whether the home screen shows now. */
  update(dt: number, home: boolean, w: number, h: number): void {
    if (this.home !== null && home !== this.home) this.age = 0;
    else if (this.age < WIPE_TIME) this.age += dt;
    this.home = home;
    if (this.age >= WIPE_TIME) {
      // cleared once as the doors finish, then left alone
      if (this.drawn) this.clear();
      this.drawn = false;
      return;
    }
    this.clear();
    this.drawn = true;
    const p = this.age / WIPE_TIME;
    // eased out: quick at first, settling at the frame's edges
    const open = 1 - (1 - p) * (1 - p) * (1 - p);
    const half = w / 2;
    const d = half * open;
    const edge = Math.max(6, w * 0.012);
    for (const side of [-1, 1]) {
      // each door's leading edge, where they met in the middle
      const lead = half + side * d;
      const x = side < 0 ? lead - half : lead;
      this.rect(x, 0, half, h).fill(DOOR);
      const ex = side < 0 ? lead - edge : lead;
      this.rect(ex, 0, edge, h).fill(P.brass).stroke({ width: 3, color: P.line });
      const rx = lead - side * edge * 2.2;
      for (let i = 0; i < RIVETS; i++) this.circle(rx, (h * (i + 0.5)) / RIVETS, edge * 0.45).fill(P.brassLight).stroke({ width: 2, color: P.line });
    }
  }
}
