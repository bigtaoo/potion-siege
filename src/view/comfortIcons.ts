// The play and access switches' icons (soundSwitches.ts), each drawn on a medal 56 across.

import { Graphics } from 'pixi.js';
import { P } from './kit';
import type { ComfortSwitch } from './soundSwitches';

export function comfortIcon(which: ComfortSwitch): Graphics {
  if (which === 'autoMerge') return mergeIcon();
  if (which === 'colorblind') return shapesIcon();
  return letterIcon();
}

/** Two small drops running together into a bigger one: a merge that comes by itself. */
function mergeIcon(): Graphics {
  return new Graphics()
    .circle(-20, -14, 9)
    .circle(-20, 14, 9)
    .fill(P.cream)
    .stroke({ width: 4, color: P.line })
    .moveTo(-10, -10).lineTo(2, -2).moveTo(-10, 10).lineTo(2, 2)
    .stroke({ width: 5, color: P.cream, cap: 'round' })
    .circle(16, 0, 14)
    .fill(P.cream)
    .stroke({ width: 4, color: P.line });
}

/** A circle, a triangle and a square: the marks that say a potion's kind beside its colour. */
function shapesIcon(): Graphics {
  return new Graphics()
    .circle(-16, -12, 11)
    .poly([16, -24, 28, -2, 4, -2])
    .rect(-8, 6, 18, 18)
    .fill(P.cream)
    .stroke({ width: 4, color: P.line, join: 'round' });
}

/** A big A beside a small one: the large text. */
function letterIcon(): Graphics {
  return new Graphics()
    .poly([-26, 24, -12, -26, 2, 24, -6, 24, -9, 12, -16, 12, -19, 24])
    .poly([12, 24, 20, -4, 28, 24, 23, 24, 21, 16, 18, 16, 16, 24])
    .fill(P.cream)
    .stroke({ width: 3, color: P.line, join: 'round' });
}
