// The light over a battle's ground, and the layers that bring the scene to life around the
// fighting: a vignette darkening the screen's corners by about a quarter, over the field and the
// wall and under everything that moves; the road's wear and the ground's grit (baked once per
// chapter, groundBake.ts); the ambient layer (cloud
// shadows, the chapter's motes, steam off the far chimneys); and on a turned field, the alchemy
// workshop behind the wall. All of it is drawn once, or moved as a few sprites a frame, and the
// ambient layer steps down with the frame governor's level, off at the lowest.

import { Graphics, type Container } from 'pixi.js';
import { DESIGN_H, DESIGN_W } from '../viewport';
import { Ambient } from './ambient';
import { roadDecals } from './ambientDecals';
import { GROUND_Y0, GROUND_Y1, groundTexture } from './groundBake';
import { Workshop } from './ambientWorkshop';
import { vignetteTexture } from './lightingBake';

/** The chapter's light on the wall and the floor (a tint, so it only darkens and shifts the hue):
 *  the stone takes the field's time of day instead of standing pale against a dark field. */
export const WALL_LIGHT: Record<string, number> = {
  bg_field: 0xfff4e4, // warm dusk
  bg_snow: 0xeaf0fa, // cold blue
  bg_rail: 0xf2ebe2, // grey-brown
  bg_foundry: 0xf2d9c4, // embers
  bg_clock: 0xcfd5e4, // night
};

/** `a` toward `b` by `t`, channel by channel. */
export function mix(a: number, b: number, t: number): number {
  let out = 0;
  for (const sh of [16, 8, 0]) out |= Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * t) << sh;
  return out;
}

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
  /** The wall and the floor the chapter's light falls on, and that light fading from one
   *  chapter's to the next. */
  private lit: Container[] = [];
  private from = 0xffffff;
  private to = 0xffffff;
  private fade = 0;
  private fadeFor = 0;

  /** Lays the layers into `view`: the decals right over the field art (under `ground`), the
   *  workshop and the ambient layer over the floor (after `floor`), the vignette right over
   *  `wall`. */
  mount(view: Container, ground: Container, floor: Container, wall: Container): void {
    view.addChildAt(this.decals, view.getChildIndex(ground));
    view.addChildAt(this.ambient.layer, view.getChildIndex(floor) + 1);
    view.addChildAt(this.workshop.lit, view.getChildIndex(floor) + 1);
    view.addChildAt(this.workshop.g, view.getChildIndex(floor) + 1);
    view.addChildAt(this.vignette, view.getChildIndex(wall) + 1);
    this.lit = [wall, ground, floor];
    this.light(this.to);
    this.place();
  }

  /** The room past the board's ends the field and the floor reach into. */
  reach(top: number, bottom: number): void {
    this.top = top;
    this.bottom = bottom;
    this.place();
  }

  /** The chapter's field `key` is under the battle now ('' for none yet): its road wear, motes
   *  and light, the light fading in from the last chapter's over `fade` seconds (with the field,
   *  as endless mode moves on a chapter). */
  chapter(key: string, fade = 0): void {
    if (key === this.key) return;
    this.key = key;
    const g = this.decals.clear();
    // the baked ground as one quad; without a canvas, the road's wear drawn as shapes
    const ground = key ? groundTexture(key) : null;
    if (ground) g.rect(0, GROUND_Y0, DESIGN_W, GROUND_Y1 - GROUND_Y0).fill({ texture: ground });
    else if (key) roadDecals(g, key);
    this.ambient.chapter(key);
    const to = WALL_LIGHT[key] ?? 0xffffff;
    this.from = this.fade > 0 ? this.now() : this.to;
    this.to = to;
    this.fadeFor = fade;
    this.fade = fade > 0 && this.from !== to ? fade : 0;
    this.light(this.now());
  }

  /** The wall's light now, part way from the last chapter's to this one's. */
  private now(): number {
    return this.fade > 0 ? mix(this.to, this.from, this.fade / this.fadeFor) : this.to;
  }

  private light(c: number): void {
    for (const l of this.lit) l.tint = c;
  }

  update(dt: number): void {
    if (this.fade > 0) {
      this.fade = Math.max(0, this.fade - dt);
      this.light(this.now());
    }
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
