// The light over a battle's ground, and the layers that bring the scene to life around the
// fighting: a vignette darkening the screen's corners by about a quarter, over the field and the
// wall and under everything that moves; the decals worn into the road; the ambient layer (cloud
// shadows, the chapter's motes, steam off the far chimneys); and on a turned field, the alchemy
// workshop behind the wall. All of it is drawn once, or moved as a few sprites a frame, and the
// ambient layer steps down with the frame governor's level, off at the lowest.

import { Graphics, type Container } from 'pixi.js';
import { DESIGN_H, DESIGN_W } from '../viewport';
import { Ambient } from './ambient';
import { roadDecals } from './ambientDecals';
import { Workshop } from './ambientWorkshop';
import { vignetteTexture } from './lightingBake';

export class Scenery {
  /** The vignette: a drawn layer, so it turns with a turned field (keepUpright skips those). */
  readonly vignette = new Graphics();
  readonly decals = new Graphics();
  readonly ambient = new Ambient();
  readonly workshop = new Workshop();
  /** The governor's level (view/quality.ts): the ambient layer's detail follows it. */
  level: () => number = () => 2;
  constructor() {
    this.vignette.label = 'vignette';
    this.decals.label = 'roadWear';
  }
  private top = 0;
  private bottom = 0;
  private key = '';

  /** Lays the layers into `view`: the decals right over the field art (under `ground`), the
   *  workshop and the ambient layer over the floor (after `floor`), the vignette right over
   *  `wall`. */
  mount(view: Container, ground: Container, floor: Container, wall: Container): void {
    view.addChildAt(this.decals, view.getChildIndex(ground));
    view.addChildAt(this.ambient.layer, view.getChildIndex(floor) + 1);
    view.addChildAt(this.workshop.lit, view.getChildIndex(floor) + 1);
    view.addChildAt(this.workshop.g, view.getChildIndex(floor) + 1);
    view.addChildAt(this.vignette, view.getChildIndex(wall) + 1);
    this.place();
  }

  /** The room past the board's ends the field and the floor reach into. */
  reach(top: number, bottom: number): void {
    this.top = top;
    this.bottom = bottom;
    this.place();
  }

  /** The chapter's field `key` is under the battle now. */
  chapter(key: string): void {
    if (key === this.key) return;
    this.key = key;
    roadDecals(this.decals.clear(), key);
    this.ambient.chapter(key);
  }

  update(dt: number): void {
    this.ambient.update(dt, this.level());
    this.workshop.update(dt, this.level());
  }

  private place(): void {
    const v = this.vignette.clear();
    const tex = vignetteTexture();
    if (tex) v.rect(0, -this.top, DESIGN_W, DESIGN_H + this.top + this.bottom).fill({ texture: tex });
    this.ambient.reach(this.top);
    this.workshop.reach(this.bottom);
  }
}
