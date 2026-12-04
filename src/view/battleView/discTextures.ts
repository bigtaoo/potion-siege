// A white disc baked once on a canvas: the round flashes, puffs and bursts of the battle's effects
// are sprites of it, stretched and tinted, instead of circles tessellated afresh every frame.

import { Texture } from 'pixi.js';
import { bakeCanvas } from '../bakeCanvas';

/** Big enough that the largest burst (some 500 across) is stretched less than twice. */
const SIZE = 256;

let disc: Texture | null | undefined;

/** The disc, filling its square to the edges; null where there is no canvas to bake it on (the
 *  tests, in node or under a stand-in document): the effects draw circles then. */
export function fxDisc(): Texture | null {
  if (disc !== undefined) return disc;
  try {
    const baked = bakeCanvas(SIZE);
    if (!baked) return (disc = null);
    const { c, ctx } = baked;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2);
    ctx.fill();
    return (disc = Texture.from(c));
  } catch {
    return (disc = null);
  }
}
