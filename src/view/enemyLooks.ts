// The enemies' art as the battle draws it: baked once per texture (see enemyBake.ts), an elite's
// with its cream rim and the rest with a dark outline, in the chapter's metal or,
// while something is on it (ice, a slow, a burn...), in its own grey so the tint of that reads as
// plainly as ever. Made on first use, on a canvas; without one (tests, a browser that will not give
// one) the art is drawn as it comes.

import { CanvasSource, Rectangle, Texture } from 'pixi.js';
import type { Enemy } from '../sim/types';
import { METALS, OUTLINE, RIM, metalled, rimmed, type Pixels } from './enemyBake';
import { forgetRigs } from './rig/rigs';
import { ENEMY_ART } from './shapes';

/** How wide an elite's rim is, in design units, on an enemy of its kind's size. */
export const RIM_WIDTH = 2.5;
/** How wide every other enemy's dark outline is, in the same units. */
export const OUTLINE_WIDTH = 2;
/** Added to the chapter in a look's key for an elite's. */
const ELITE = 10;

/** The tint of what is on `e`, the strongest first; white when nothing is. */
export function statusTint(e: Enemy): number {
  if (e.freezeTime > 0) return 0x9fe8ff;
  if (e.slowTime > 0) return 0xc4dcff;
  if (e.burnTime > 0) return 0xffb27a;
  if (e.chargeTime > 0) return 0xfff2a0;
  if (e.markTime > 0) return 0xdcb8ff;
  if (e.rust > 0) return 0xe0a878;
  if (e.poisonTime > 0) return 0xc8f0a0;
  return 0xffffff;
}

/** The metal of chapter `chapter` (1-based); past the last one, the last one's. */
export function chapterMetal(chapter: number): (typeof METALS)[number] {
  return METALS[Math.max(0, Math.min(METALS.length - 1, chapter - 1))];
}

/** Each base texture's baked looks: 0 the grey one, 1-5 the chapters', each plus ELITE for an
 *  elite's. Only the grey ones, the last chapter asked for and the one baked ahead for the next
 *  band are kept: endless mode walks through all five. */
const baked = new Map<Texture, Map<number, Texture>>();
/** The hit circle each base was first baked for, to bake it ahead for the next band. */
const radii = new Map<Texture, number>();
let kept = 0;
let ahead = 0;

/** How long a look let go of is kept before it is freed: by then no wreck (wrecks.ts) or pooled
 *  sprite still draws it. */
export const RETIRE_MS = 3000;
const retired: Texture[] = [];
let sweep: ReturnType<typeof setTimeout> | undefined;

/** Frees `t` (its canvas, its GPU copy and the rigs cut from it) RETIRE_MS from now. */
function retire(t: Texture): void {
  retired.push(t);
  sweep ??= setTimeout(() => {
    sweep = undefined;
    for (const r of retired.splice(0)) {
      forgetRigs(r);
      r.destroy(true);
    }
  }, RETIRE_MS);
}

/** Lets go of every chapter's looks but `chapter`'s and the one baked ahead. */
function keepOnly(chapter: number): void {
  if (chapter === kept) return;
  kept = chapter;
  for (const [base, looks] of baked) {
    for (const [k, t] of looks) {
      const c = k % ELITE;
      if (c === 0 || c === chapter || c === ahead) continue;
      looks.delete(k);
      if (t !== base) retire(t);
    }
  }
}

/** Reads `base`'s pixels off a canvas; undefined without a 2D context. */
function pixelsOf(base: Texture): Pixels | undefined {
  const f = base.frame;
  const c = document.createElement('canvas');
  c.width = f.width;
  c.height = f.height;
  const ctx = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null;
  if (!ctx) return undefined;
  ctx.drawImage(base.source.resource as CanvasImageSource, f.x, f.y, f.width, f.height, 0, 0, f.width, f.height);
  return ctx.getImageData(0, 0, f.width, f.height);
}

/** `px` (`pad` bigger on each side than `base`) as a texture the size of `base`: a sprite of it
 *  stands where one of `base` would, the rim spilling past its edges. */
function textureOf(base: Texture, px: Pixels, pad: number): Texture | undefined {
  const c = document.createElement('canvas');
  c.width = px.width;
  c.height = px.height;
  const ctx = c.getContext('2d');
  if (!ctx) return undefined;
  ctx.putImageData(new ImageData(px.data as Uint8ClampedArray<ArrayBuffer>, px.width, px.height), 0, 0);
  return new Texture({
    source: new CanvasSource({ resource: c }),
    orig: new Rectangle(0, 0, base.width, base.height),
    trim: pad ? new Rectangle(-pad, -pad, px.width, px.height) : undefined,
  });
}

/** `base` (art of an enemy kind `radius` across its hit circle), rimmed in cream if an `elite` and
 *  outlined dark if not, in the metal of `chapter` or with 0 in its own grey. `base` itself when it cannot be baked. */
export function enemyLook(base: Texture, radius: number, chapter: number, elite = false): Texture {
  if (chapter > 0) keepOnly(chapter);
  let looks = baked.get(base);
  if (!looks) {
    baked.set(base, (looks = new Map()));
    radii.set(base, radius);
  }
  const key = chapter + (elite ? ELITE : 0);
  let have = looks.get(key);
  if (!have) looks.set(key, (have = bake(base, radius, chapter, elite)));
  return have;
}

function bake(base: Texture, radius: number, chapter: number, elite: boolean): Texture {
  try {
    const px = pixelsOf(base);
    if (!px) return base;
    const width = elite ? RIM_WIDTH : OUTLINE_WIDTH;
    const pad = Math.max(1, Math.round((width * base.height) / (radius * ENEMY_ART.height)));
    if (chapter > 0) metalled(px, chapterMetal(chapter));
    return textureOf(base, rimmed(px, pad, elite ? RIM : OUTLINE), pad) ?? base;
  } catch (err) {
    console.warn('enemy art: could not bake, drawing it as it comes', err);
    return base;
  }
}

/** Bakes `chapter`'s looks of every enemy the current chapter has drawn, one per idle moment, so
 *  the next band does not stall its first frames baking them. Called every frame; it starts once
 *  per chapter. */
export function bakeAhead(chapter: number): void {
  if (kept === 0 || chapter <= 0 || chapter === ahead || chapter === kept) return;
  ahead = chapter;
  const todo: [Texture, number][] = [];
  for (const [base, looks] of baked) {
    for (const k of looks.keys()) if (k % ELITE === kept) todo.push([base, chapter + (k >= ELITE ? ELITE : 0)]);
  }
  const next = (): void => {
    const job = todo.pop();
    // a band changed again meanwhile: what is left is not wanted any more
    if (!job || (ahead !== chapter && kept !== chapter)) return;
    const [base, key] = job;
    const looks = baked.get(base);
    if (looks && !looks.has(key)) looks.set(key, bake(base, radii.get(base) ?? 1, chapter, key >= ELITE));
    idle(next);
  };
  idle(next);
}

/** Runs `fn` when the page is idle; Safari before 18 has no requestIdleCallback. */
function idle(fn: () => void): void {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 2000 });
  else setTimeout(fn, 50);
}
