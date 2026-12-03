// Textures the scene bakes once on a canvas: the vignette over the board, and a soft white dot
// stretched and tinted into motes, puffs, glows and cloud shadows.

import { Texture } from 'pixi.js';

/** How much the very corners darken, and the shade of the dark (a warm near-black). */
export const CORNER = 0.25;
const SHADE = '20,14,10';

/** The baked vignette and soft-dot textures (made on first use), or none where there is no
 *  canvas to draw on (the tests). */
const baked = new Map<string, Texture | null>();

/** A canvas `w` x `h` drawn by `draw`, as a texture; null where there is no canvas. */
export function bake(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Texture | null {
  if (baked.has(key)) return baked.get(key) ?? null;
  const c = typeof document !== 'undefined' && typeof document.createElement === 'function' ? document.createElement('canvas') : undefined;
  const ctx = c?.getContext('2d');
  let tex: Texture | null = null;
  if (c && ctx) {
    c.width = w;
    c.height = h;
    draw(ctx);
    tex = Texture.from(c);
  }
  baked.set(key, tex);
  return tex;
}

/** The vignette: clear across the middle, a tenth dark at the middle of each edge, CORNER dark
 *  at the corners. A square, stretched over the whole board. */
export function vignetteTexture(): Texture | null {
  return bake('vignette', 128, 128, (ctx) => {
    // the corners are the gradient's end, the edges' middles 0.71 of the way out
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64 * Math.SQRT2);
    for (const [at, a] of [[0, 0], [0.42, 0], [0.71, 0.1], [0.86, 0.17], [1, CORNER]]) g.addColorStop(at, `rgba(${SHADE},${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

/** A white dot with a soft edge, to be stretched and tinted into motes, puffs and glows. */
export function softDot(): Texture {
  return bake('soft', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, a] of [[0, 1], [0.35, 0.85], [0.7, 0.3], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }) ?? Texture.WHITE;
}

/** A white leaf, pointed at both ends with a darker rib, to be tinted and spun as it falls. */
export function leafShape(): Texture {
  return bake('leaf', 32, 16, (ctx) => {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(1, 8);
    ctx.quadraticCurveTo(16, -3, 31, 8);
    ctx.quadraticCurveTo(16, 19, 1, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4, 8);
    ctx.lineTo(28, 8);
    ctx.stroke();
  }) ?? Texture.WHITE;
}
