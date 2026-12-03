// The scenery (lighting.ts and the ambient modules under it) in its own chunk, fetched once the
// first frames are on screen, so the first battle's first frame waits for none of its bytes or
// its drawing. Until it is in, this holds what the field told it (where to lay the layers, how
// far the field reaches, the chapter, the governor's level) and hands it all over when it comes;
// the layers then fade in, and the wall's light fades from plain to the chapter's, so nothing
// pops in under the player.

import type { Container } from 'pixi.js';
import type { Scenery } from './lighting';

/** Frames on screen before the scenery is fetched: the first frame is up two frames in (app.ts). */
export const SCENERY_AFTER = 3;
/** Seconds its layers take to fade in once it is in. */
export const SCENERY_FADE = 0.6;

export class LazyScenery {
  /** The scenery once it is in. */
  scenery: Scenery | null = null;
  /** The governor's level (view/quality.ts): the ambient layer's detail follows it. */
  level: () => number = () => 2;
  private at: [Container, Container, Container, Container] | null = null;
  private room: [number, number] = [0, 0];
  private key = '';
  private frames = 0;
  private asked: Promise<void> | null = null;
  private shown = 0;

  constructor(private readonly fetch: () => Promise<typeof import('./lighting')> = () => import('./lighting')) {}

  mount(view: Container, ground: Container, floor: Container, wall: Container): void {
    this.at = [view, ground, floor, wall];
    this.scenery?.mount(view, ground, floor, wall);
  }

  reach(top: number, bottom: number): void {
    this.room = [top, bottom];
    this.scenery?.reach(top, bottom);
  }

  chapter(key: string, fade = false): void {
    this.key = key;
    this.scenery?.chapter(key, fade);
  }

  update(dt: number): void {
    const s = this.scenery;
    if (!s) {
      if (++this.frames >= SCENERY_AFTER) void this.load();
      return;
    }
    s.level = this.level;
    s.update(dt);
    if (this.shown < 1) {
      this.shown = Math.min(1, this.shown + dt / SCENERY_FADE);
      for (const l of this.layers(s)) l.alpha = this.shown;
    }
  }

  /** Fetches the scenery (once) and hands it what it has missed. */
  load(): Promise<void> {
    this.asked ??= this.fetch().then(
      (m) => {
        const s = new m.Scenery();
        for (const l of this.layers(s)) l.alpha = 0;
        if (this.at) s.mount(...this.at);
        s.reach(...this.room);
        if (this.key) s.chapter(this.key, true);
        this.scenery = s;
      },
      () => {},
    );
    return this.asked;
  }

  private layers(s: Scenery): Container[] {
    return [s.vignette, s.decals, s.ambient.layer, s.workshop.g, s.workshop.lit];
  }
}
