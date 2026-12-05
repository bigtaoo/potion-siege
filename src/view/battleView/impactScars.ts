// The marks the battle leaves on the road: fire scorches it, ice frosts it, poison and acid eat
// at it. Each stays 5-7 s and fades; marks of a kind close together run into one, and past a cap
// the oldest goes. Drawn as sprites of three textures baked on a canvas the first time they are
// needed (after the first frame), so the road costs nothing to redraw each frame. Kept faint, a
// stain rather than a hole: the hit's own blast is the loud part, and the brass enemies have to
// stay clear on top of the marks.

import { Container, Sprite, Texture } from 'pixi.js';
import type { HeroKind } from '../../sim/types';

export type ScarKind = 'scorch' | 'frost' | 'acid';

/** The mark each kind of hit leaves, if any. */
export const SCAR_OF: Partial<Record<HeroKind | 'poison', ScarKind>> = { fire: 'scorch', ice: 'frost', poison: 'acid' };

/** The most marks on the road at once. */
export const MAX_SCARS = 24;
/** Seconds a mark stays: from SCAR_LIFE[0] to SCAR_LIFE[1], by where it fell. */
export const SCAR_LIFE = [5, 7] as const;
/** Seconds a mark takes to come in and to fade out at the end. */
const FADE_IN = 0.15;
const FADE_OUT = 1.5;
/** How much bigger a mark grows as others run into it, at most. */
const GROW = 1.4;
/** The baked textures' size, in pixels. */
const SIZE = 128;

interface Scar {
  kind: ScarKind;
  x: number;
  y: number;
  r: number;
  base: number;
  age: number;
  life: number;
  turn: number;
}

/** A number 0..1 from a place, the same each time: no dice taken from the battle. */
function hash(x: number, y: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

const baked = new Map<ScarKind, Texture>();

/** A ragged blob round the canvas's middle, out to `r` pixels. */
function blob(ctx: CanvasRenderingContext2D, r: number, seed: number, points = 14): void {
  const c = SIZE / 2;
  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const d = r * (0.78 + 0.22 * hash(i, seed));
    if (i === 0) ctx.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d);
    else ctx.lineTo(c + Math.cos(a) * d, c + Math.sin(a) * d);
  }
  ctx.closePath();
}

function paint(ctx: CanvasRenderingContext2D, kind: ScarKind): void {
  const c = SIZE / 2;
  const R = c - 4;
  if (kind === 'scorch') {
    blob(ctx, R, 1, 16);
    ctx.fillStyle = 'rgba(70,50,34,0.28)';
    ctx.fill();
    blob(ctx, R * 0.62, 2, 11);
    ctx.fillStyle = 'rgba(46,30,20,0.3)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,26,16,0.3)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + 0.4;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * R * 0.2, c + Math.sin(a) * R * 0.2);
      ctx.lineTo(c + Math.cos(a + 0.2) * R * 0.85, c + Math.sin(a + 0.2) * R * 0.85);
      ctx.stroke();
    }
  } else if (kind === 'frost') {
    blob(ctx, R, 3, 18);
    ctx.fillStyle = 'rgba(196,238,255,0.3)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,150,210,0.4)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (const [dx, dy, s] of [[-18, -10, 12], [16, 8, 9], [2, 22, 7]]) {
      ctx.beginPath();
      ctx.moveTo(c + dx - s, c + dy);
      ctx.lineTo(c + dx + s, c + dy);
      ctx.moveTo(c + dx, c + dy - s);
      ctx.lineTo(c + dx, c + dy + s);
      ctx.stroke();
    }
  } else {
    blob(ctx, R, 5, 12);
    ctx.fillStyle = 'rgba(150,210,60,0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,110,20,0.4)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,255,176,0.5)';
    ctx.lineWidth = 2;
    for (const [dx, dy, s] of [[-14, -8, 9], [18, 10, 6], [-4, 20, 5]]) {
      ctx.beginPath();
      ctx.arc(c + dx, c + dy, s, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

/** The mark's texture, baked the first time; the plain white one without a canvas (the tests). */
export function scarTexture(kind: ScarKind): Texture {
  const had = baked.get(kind);
  if (had) return had;
  const cv = typeof document !== 'undefined' && typeof document.createElement === 'function' ? document.createElement('canvas') : undefined;
  if (cv) cv.width = cv.height = SIZE;
  const ctx = cv?.getContext?.('2d');
  let tex: Texture = Texture.WHITE;
  if (cv && ctx) {
    paint(ctx, kind);
    tex = Texture.from(cv);
  }
  baked.set(kind, tex);
  return tex;
}

export class Scars extends Container {
  private readonly list: Scar[] = [];

  clear(): void {
    this.list.length = 0;
    for (const s of this.children) s.visible = false;
  }

  /** How many marks are on the road. */
  get count(): number {
    return this.list.length;
  }

  /** Marks the road at (x, y), `r` across. One of its kind close by takes it in and grows a
   *  little, keeping its age, so a spot under steady fire still fades in its 5-7 s; one already
   *  fading takes nothing in, and a fresh mark goes down over it. */
  add(kind: ScarKind, x: number, y: number, r: number): void {
    for (const s of this.list) {
      if (s.kind !== kind || s.life - s.age < FADE_OUT) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d > (s.r + r) * 0.5) continue;
      s.base = Math.max(s.base, r);
      s.r = Math.min(s.base * GROW, Math.max(s.r, r, s.r + r * 0.1));
      return;
    }
    const h = hash(x, y);
    const scar: Scar = { kind, x, y, r, base: r, age: 0, life: SCAR_LIFE[0] + (SCAR_LIFE[1] - SCAR_LIFE[0]) * h, turn: h * Math.PI * 2 };
    if (this.list.length >= MAX_SCARS) {
      let oldest = 0;
      for (let i = 1; i < this.list.length; i++) if (this.list[i].life - this.list[i].age < this.list[oldest].life - this.list[oldest].age) oldest = i;
      this.list[oldest] = scar;
    } else this.list.push(scar);
  }

  /** Ages the marks by `dt` seconds and lays them on the road. */
  update(dt: number): void {
    let n = 0;
    for (const s of this.list) if ((s.age += dt) < s.life) this.list[n++] = s;
    this.list.length = n;
    for (let i = 0; i < n; i++) {
      const s = this.list[i];
      let sp = this.children[i] as Sprite | undefined;
      if (!sp) {
        sp = new Sprite();
        sp.anchor.set(0.5);
        this.addChild(sp);
      }
      sp.texture = scarTexture(s.kind);
      sp.visible = true;
      sp.position.set(s.x, s.y);
      sp.rotation = s.turn;
      // a little flatter than round, as a mark on the ground is seen from above at a slant
      sp.width = s.r * 2;
      sp.height = s.r * 1.7;
      sp.alpha = Math.min(1, s.age / FADE_IN, (s.life - s.age) / FADE_OUT);
    }
    for (let i = n; i < this.children.length; i++) this.children[i].visible = false;
  }
}
