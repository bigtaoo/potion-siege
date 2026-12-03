// The ambient layer over a battle's field, under the wall and everything that moves: the shadows
// of a few clouds sliding over it, the chapter's motes (leaves on the factory field, snow, rail
// dust, foundry sparks, fireflies round the clock tower) and steam rising off the far chimneys in
// the field art. Each sprite's place is worked out from the time and its own repeatable numbers,
// never Math.random, so it drifts the same on every run and costs nothing but its sprite. They
// drift across the screen as it is held, a turned field or not. The governor's level sets the
// detail: everything at the top, half the motes below it, nothing at the lowest; and nothing for
// a player who asked for less motion.

import { Container, Sprite, type Texture } from 'pixi.js';
import { aside, isLand } from '../landView';
import { reducedMotion } from '../media';
import { DESIGN_W } from '../viewport';
import { leafShape, softDot } from './lightingBake';
import { WALL_BOTTOM } from './wall';

type Mote = 'leaf' | 'snow' | 'dust' | 'spark' | 'firefly';

export interface AmbientLook {
  mote: Mote;
  colors: number[];
  /** How many motes at full detail, and their smallest and largest size across (design units). */
  count: number;
  size: [number, number];
  /** How fast they drift across and down the screen (units a second; up when negative), and
   *  how far they sway from side to side. */
  drift: [number, number];
  sway: number;
  alpha: number;
  /** The far chimneys' mouths in the field art, in its own 1080 x 1456 pixels. */
  chimneys: [number, number][];
  /** How dark the cloud shadows are. */
  cloud: number;
}

/** The field art's height in its own pixels: the chimneys are placed in them. */
const ART_H = 1456;
export const LOOKS: Record<string, AmbientLook> = {
  bg_field: { mote: 'leaf', colors: [0x8aa83c, 0xc9a640, 0x6f8f34, 0xcf7f3e], count: 14, size: [12, 18], drift: [34, 42], sway: 28, alpha: 0.9, chimneys: [[215, 100], [278, 95], [815, 80], [865, 95]], cloud: 0.13 },
  bg_snow: { mote: 'snow', colors: [0xffffff, 0xeef4ff], count: 44, size: [6, 12], drift: [16, 72], sway: 18, alpha: 0.85, chimneys: [], cloud: 0.08 },
  bg_rail: { mote: 'dust', colors: [0xe0d0b0, 0xc6b494], count: 26, size: [5, 9], drift: [28, 6], sway: 14, alpha: 0.45, chimneys: [], cloud: 0.13 },
  bg_foundry: { mote: 'spark', colors: [0xffb347, 0xff7a30, 0xffd27a], count: 26, size: [5, 8], drift: [18, -62], sway: 20, alpha: 0.95, chimneys: [[330, 14], [760, 14]], cloud: 0.1 },
  bg_clock: { mote: 'firefly', colors: [0xe6ff8a, 0xfff0a0], count: 18, size: [9, 13], drift: [6, -4], sway: 40, alpha: 0.9, chimneys: [], cloud: 0.1 },
};
const CLOUDS = 3;
const CLOUD_SIZE = [640, 400];
const CLOUD_DRIFT = 12;
/** Puffs of steam on each chimney, the seconds each one rises for, and how far it rises. */
const PUFFS = 5;
const PUFF_LIFE = 3.6;
const PUFF_RISE = 110;
/** How far past the field's edges a mote goes before it comes round again, out of sight. */
const MARGIN = 40;

/** A repeatable 0-1 number. */
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** `a` wrapped into 0..`n`. */
function wrap(a: number, n: number): number {
  return a - Math.floor(a / n) * n;
}

export class Ambient {
  readonly layer = new Container();
  private readonly clouds: Sprite[] = [];
  private readonly motes: Sprite[] = [];
  private readonly puffs: Sprite[] = [];
  private look: AmbientLook | null = null;
  /** How many of the puffs the chapter's chimneys use. */
  private puffCount = 0;
  private time = 0;
  private top = 0;

  constructor() {
    this.layer.label = 'ambient';
    this.layer.visible = false;
  }

  /** The field reaches `top` above the board. */
  reach(top: number): void {
    this.top = top;
  }

  /** The chapter's field `key` is under the battle now: its motes and chimneys. */
  chapter(key: string): void {
    const look = (this.look = LOOKS[key] ?? null);
    if (!look) return;
    const dot = softDot();
    this.fill(this.clouds, CLOUDS, dot);
    this.fill(this.motes, look.count, look.mote === 'leaf' ? leafShape() : dot);
    this.fill(this.puffs, (this.puffCount = look.chimneys.length * PUFFS), dot);
    this.motes.slice(0, look.count).forEach((s, i) => {
      s.tint = look.colors[i % look.colors.length];
      const d = look.size[0] + (look.size[1] - look.size[0]) * hash(i * 3.7 + 1);
      s.scale.set(d / s.texture.width, (look.mote === 'leaf' ? d / 2 : d) / s.texture.height);
    });
    for (const s of this.clouds) s.tint = 0x0c1018;
    for (const s of this.puffs) s.tint = 0xe9e4da;
  }

  /** Moves everything `dt` seconds on, at the governor's `level` of detail. */
  update(dt: number, level: number): void {
    const on = level > 0 && this.look !== null && !reducedMotion();
    this.layer.visible = on;
    if (!on || !this.look) return;
    const t = (this.time += dt);
    const land = isLand();
    // the field in screen terms: `across` wide and `down` high
    const across = land ? WALL_BOTTOM + this.top : DESIGN_W;
    const down = land ? DESIGN_W : WALL_BOTTOM + this.top;
    const turn = land ? -Math.PI / 2 : 0;
    const look = this.look;
    this.clouds.forEach((s, i) => {
      const u = wrap(hash(i + 40) * across + CLOUD_DRIFT * t * (0.8 + 0.4 * hash(i + 41)), across + CLOUD_SIZE[0]) - CLOUD_SIZE[0] / 2;
      const v = ((i + 0.5) / CLOUDS) * down + Math.sin(t * 0.05 + i * 2) * 60;
      this.put(s, u, v, land);
      s.rotation = turn;
      s.width = CLOUD_SIZE[0];
      s.height = CLOUD_SIZE[1];
      s.alpha = look.cloud;
    });
    const shown = level >= 2 ? look.count : Math.ceil(look.count / 2);
    this.motes.forEach((s, i) => {
      s.visible = i < shown && i < look.count;
      if (!s.visible) return;
      this.mote(s, i, t, across, down, land);
      s.rotation += turn;
    });
    for (let i = 0; i < this.puffCount; i++) this.puff(this.puffs[i], i, t, land);
  }

  private mote(s: Sprite, i: number, t: number, across: number, down: number, land: boolean): void {
    const look = this.look as AmbientLook;
    const pace = 0.7 + 0.6 * hash(i * 5.1 + 2);
    const phase = hash(i * 9.3 + 3) * Math.PI * 2;
    const u = wrap(hash(i * 7.1 + 4) * across + look.drift[0] * pace * t + Math.sin(t * 0.9 * pace + phase) * look.sway, across + 2 * MARGIN) - MARGIN;
    const v = wrap(hash(i * 2.9 + 5) * down + look.drift[1] * pace * t, down + 2 * MARGIN) - MARGIN;
    this.put(s, u, v, land);
    let a = look.alpha;
    s.rotation = 0;
    if (look.mote === 'leaf') s.rotation = t * (1.5 + hash(i + 6)) + phase;
    else if (look.mote === 'spark') a *= 0.55 + 0.45 * Math.sin(t * 11 + phase * 5);
    else if (look.mote === 'firefly') a *= Math.sin(t * 1.3 * pace + phase) ** 2;
    s.alpha = Math.max(0, a);
  }

  private puff(s: Sprite, i: number, t: number, land: boolean): void {
    const look = this.look as AmbientLook;
    const [cx, cy] = look.chimneys[Math.floor(i / PUFFS)];
    const age = wrap(t / PUFF_LIFE + (i % PUFFS) / PUFFS + hash(Math.floor(i / PUFFS)) * 0.3, 1);
    // the chimney in the stretched field, then up and a little across the screen from it
    const y = -this.top + (cy * (WALL_BOTTOM + this.top)) / ART_H;
    const at = aside(cx, y, 30 * age + Math.sin(age * 5 + i) * 6, -PUFF_RISE * age);
    s.position.set(at.x, at.y);
    const d = 22 + 64 * age;
    s.width = d;
    s.height = d;
    s.alpha = 0.4 * (1 - age) * Math.min(1, age * 6);
    s.rotation = land ? -Math.PI / 2 : 0;
  }

  /** Puts `s` at (u, v) across and down the field as the screen shows it. */
  private put(s: Sprite, u: number, v: number, land: boolean): void {
    if (land) s.position.set(v, WALL_BOTTOM - u);
    else s.position.set(u, v - this.top);
  }

  /** Shows the first `n` sprites of `list` as `tex`, making more in the layer where it is
   *  short, and hides the rest. */
  private fill(list: Sprite[], n: number, tex: Texture): void {
    while (list.length < n) {
      const s = new Sprite(tex);
      s.anchor.set(0.5);
      list.push(this.layer.addChild(s));
    }
    list.forEach((s, i) => {
      s.texture = tex;
      s.visible = i < n;
    });
  }
}
