// The scenery (lighting.ts and the ambient modules under it) in its own chunk, fetched once the
// first frame is on screen and the page has a moment to spare, so the first battle's first frame
// waits for none of its bytes or its drawing. Until it is in, this holds what the field told it
// (where to lay the layers, how far the field reaches, the chapter, the governor's level) and
// hands it all over when it comes; the layers then fade in, and the wall's light fades from plain
// to the chapter's, so nothing pops in under the player. A field never laid out with its art
// (nowhere to mount the scenery) never fetches it; a fetch that fails is tried again a while on.

import type { Container } from 'pixi.js';
import type { Scenery } from './lighting';

/** Seconds its layers take to fade in once it is in. */
export const SCENERY_FADE = 0.6;
/** Seconds the wall takes to come into the chapter's light once the scenery is in. */
export const WALL_IN = 1.2;
/** Frames the field is updated with the scenery mounted and not in before it is fetched anyway
 *  (where nothing scheduled it), and again after a fetch failed; and how many fetches it tries. */
export const SCENERY_LATE = 120;
export const SCENERY_TRIES = 3;
/** Animation frames to wait for the first frame's mark (app.ts) before going ahead without it. */
const MARK_WAIT = 300;

/** Calls `go` once the first frame is on screen (app.ts marks `first_frame`) and the page is
 *  idle; nothing where there are no animation frames (the tests). */
export function afterFirstFrame(go: () => void): void {
  if (typeof requestAnimationFrame !== 'function') return;
  const idle = (): void => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 1000 });
    else setTimeout(go, 0);
  };
  let n = 0;
  const tick = (): void => {
    if (performance.getEntriesByName('first_frame').length > 0 || ++n >= MARK_WAIT) idle();
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export class LazyScenery {
  /** The scenery once it is in. */
  scenery: Scenery | null = null;
  /** The governor's level (view/quality.ts): the ambient layer's detail follows it. */
  level: () => number = () => 2;
  private at: [Container, Container, Container, Container] | null = null;
  private room: [number, number] = [0, 0];
  private key = '';
  private frames = 0;
  private tries = 0;
  private asked: Promise<void> | null = null;
  private shown = 0;

  constructor(
    private readonly fetch: () => Promise<typeof import('./lighting')> = () => import('./lighting'),
    private readonly soon: (go: () => void) => void = afterFirstFrame,
  ) {}

  mount(view: Container, ground: Container, floor: Container, wall: Container): void {
    const first = !this.at;
    this.at = [view, ground, floor, wall];
    this.scenery?.mount(view, ground, floor, wall);
    if (first && !this.scenery) this.soon(() => void this.load());
  }

  reach(top: number, bottom: number): void {
    this.room = [top, bottom];
    this.scenery?.reach(top, bottom);
  }

  /** The chapter's field `key` is under the battle now ('' for none yet), its light fading in
   *  over `fade` seconds. */
  chapter(key: string, fade = 0): void {
    this.key = key;
    this.scenery?.chapter(key, fade);
  }

  update(dt: number): void {
    const s = this.scenery;
    if (!s) {
      if (this.at && !this.asked && this.tries < SCENERY_TRIES && ++this.frames >= SCENERY_LATE) void this.load();
      return;
    }
    s.level = this.level;
    s.update(dt);
    if (this.shown < 1) {
      this.shown = Math.min(1, this.shown + dt / SCENERY_FADE);
      for (const l of this.layers(s)) l.alpha = this.shown;
    }
  }

  /** Fetches the scenery (once, unless that fails) and hands it what it has missed. */
  load(): Promise<void> {
    if (this.scenery) return Promise.resolve();
    this.asked ??= this.fetch().then(
      (m) => {
        const s = new m.Scenery();
        for (const l of this.layers(s)) l.alpha = 0;
        if (this.at) s.mount(...this.at);
        s.reach(...this.room);
        if (this.key) s.chapter(this.key, WALL_IN);
        this.scenery = s;
      },
      () => {
        this.tries++;
        this.frames = 0;
        this.asked = null;
      },
    );
    return this.asked;
  }

  private layers(s: Scenery): Container[] {
    return [s.vignette, s.decals, s.ambient.layer, s.workshop.g, s.workshop.lit];
  }
}
