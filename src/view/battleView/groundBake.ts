// The ground's wear and detail for a chapter, baked once onto a canvas: the road's ruts, cracks and
// shed parts (ambientDecals.ts) and the grit and pebbles over the open middle (groundDetail.ts), as
// one texture the field shows as a single quad. Nothing of it is redrawn or batched shape by shape
// a frame. Only the chapter on screen keeps its texture: endless mode walks through all five.

import { Texture } from 'pixi.js';
import { DESIGN_W } from '../viewport';
import { roadDecals, seedOf } from './ambientDecals';
import { CanvasPen } from './decalPen';
import { groundDetail } from './groundDetail';
import { WALL_TOP } from './wall';

/** The stretch of the field the texture covers: from below the top down to the wall's top. */
export const GROUND_Y0 = 180;
export const GROUND_Y1 = WALL_TOP;

let have: { key: string; tex: Texture } | null = null;

/** `key`'s ground as a texture DESIGN_W wide from GROUND_Y0 to GROUND_Y1, the last chapter's let
 *  go of; null where there is no canvas to draw on (the tests). */
export function groundTexture(key: string): Texture | null {
  if (have?.key === key) return have.tex;
  const c = typeof document !== 'undefined' && typeof document.createElement === 'function' ? document.createElement('canvas') : undefined;
  const ctx = c?.getContext('2d');
  if (!c || !ctx) return null;
  c.width = DESIGN_W;
  c.height = Math.round(GROUND_Y1 - GROUND_Y0);
  const pen = new CanvasPen(ctx, -GROUND_Y0);
  groundDetail(pen, key, seedOf(key), GROUND_Y0 + 20, GROUND_Y1 - 30);
  roadDecals(pen, key);
  have?.tex.destroy(true);
  have = { key, tex: Texture.from(c) };
  return have.tex;
}
