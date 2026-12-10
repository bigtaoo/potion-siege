// The view of S18's tide, stone and umbra (ref/design/s18-units-batch1.md, 八) and batch 2's amber,
// comet and charm (s18-units-batch2.md), a lazy chunk that rides in the army's (view/army imports
// it): it fills the main chunk's tables as it loads, which till then fall back (a plain octagon body,
// CALM's temperament, a grey reaction ring).

import type { Graphics } from 'pixi.js';
import type { Kind2 } from '../../sim/kinds2Hooks';
import type { ReactionId } from '../../sim/types';
import { POTIONS } from '../art';
import { REACTION_COLORS } from '../battleView/reactionFx';
import { HIT_TIME, MORE_HITS } from '../effects';
import { SHAPES, type Shape } from '../kindMarks';
import { TEMPERS } from '../temper';
import { K2_HIT_TIME, K2_HITS } from './hits';
import { heart, star5 } from './hits2';
import { K2_TEMPERS } from './tempers';

const FILL = 0xfff6e0;

/** The colourblind marks: three bubbles, a hexagon, a crescent, a bell jar, a star, a heart: unlike the nine older ones. */
const MARKS: Record<Kind2, Shape> = {
  // three bubbles in a heap: the tide's
  tide: (g, x, y, s) =>
    void g.circle(x - s * 0.45, y + s * 0.38, s * 0.42).circle(x + s * 0.45, y + s * 0.38, s * 0.42).circle(x, y - s * 0.4, s * 0.42).fill(FILL),
  // a hexagon: the stone's block
  stone: (g, x, y, s) => {
    const pts: number[] = [];
    for (let i = 0; i < 6; i++) pts.push(x + Math.cos((i * Math.PI) / 3) * s, y + Math.sin((i * Math.PI) / 3) * s);
    g.poly(pts).fill(FILL);
  },
  // a crescent, horns to the right: the umbra's dark moon
  umbra: (g: Graphics, x, y, s) =>
    void g
      .arc(x, y, s, 0.9147, 2 * Math.PI - 0.9147)
      .arc(x + s * 0.5, y, s * 0.8, 2 * Math.PI - 1.4328, 1.4328, true)
      .fill(FILL),
  // a bell jar: a dome on a bar, the amber's
  amber: (g, x, y, s) =>
    void g.arc(x, y + s * 0.3, s * 0.8, Math.PI, 0).lineTo(x + s, y + s * 0.3).lineTo(x + s, y + s * 0.75).lineTo(x - s, y + s * 0.75).fill(FILL),
  // a five-point star: the comet's
  comet: (g, x, y, s) => void star5(g, x, y + s * 0.08, s).fill(FILL),
  // a heart: the charm's
  charm: (g, x, y, s) => void heart(g, x, y + s * 0.05, s * 0.9).fill(FILL),
};

/** The fourteen reactions' colours: main (ring and name), spark. */
const RX: Partial<Record<ReactionId, readonly [number, number]>> = {
  conduct: [0x5fd6e0, 0xfff07a],
  flashFreeze: [0xbff3ff, 0x1fa3a8],
  overgrow: [0x5cc46a, 0x8fe4ff],
  mud: [0x8a5a35, 0x1fa3a8],
  magma: [0xff6a1f, 0xb5652b],
  sandstorm: [0xe0b483, 0xeafff8],
  eclipse: [0x6a4fd0, 0xfff27a],
  blight: [0x8a4fc0, 0x9be35a],
  static: [0xffd24a, 0xe8a020],
  gild: [0xffe08a, 0xfff27a],
  meteor: [0xff7a3d, 0x5b6fe0],
  constellation: [0x8fa0ff, 0xfff3b0],
  heartbreak: [0xc0306a, 0x7b6ad6],
  waltz: [0xff9cc4, 0xeafff8],
};

/** The tide's two-necked flask, the stone's twin-handled clay jar and the umbra's hourglass. The
 *  marks borrow the older shapes: the stone's pebbles rise as poison's bubbles do, the umbra's
 *  smoke curls as wind's rings. */
POTIONS.tide = {
  file: 'potion_tide_body',
  eyes: [[0.323, 0.627], [0.65, 0.627]],
  eyeSize: [0.07, 0.072],
  lid: 0x11717d,
  limb: 0x0d5a63,
  mark: 'drop',
  glow: [0x0d6f78, 0x2ab3b8, 0xc8fbff],
  neck: [0.437, 0.03],
};
POTIONS.stone = {
  file: 'potion_stone_body',
  eyes: [[0.394, 0.382], [0.612, 0.382]],
  eyeSize: [0.056, 0.055],
  lid: 0xe77e45,
  limb: 0x9a4a22,
  mark: 'acid',
  glow: [0x7a3f17, 0xb5652b, 0xf2b36b],
  neck: [0.505, 0.03],
  size: 0.9,
};
POTIONS.umbra = {
  file: 'potion_umbra_body',
  eyes: [[0.308, 0.7], [0.708, 0.697]],
  eyeSize: [0.09, 0.066],
  lid: 0x311c69,
  limb: 0x231650,
  mark: 'wind',
  glow: [0x2a2350, 0x7b6ad6, 0xd9ccff],
  neck: [0.5, 0.02],
};
/** Batch 2's amber: a bell jar with no neck, its eyes in the amber; its glow rises as light's rays do. */
POTIONS.amber = {
  file: 'potion_amber_body',
  eyes: [[0.341, 0.431], [0.682, 0.434]],
  eyeSize: [0.08, 0.06],
  lid: 0xc77a10,
  limb: 0x7a4a1c,
  mark: 'ray',
  glow: [0x7a4a08, 0xe8a020, 0xffe08a],
  neck: [0.5, 0.0],
};
/** Comet: a star-shaped flask with a corked neck, starlight in the night-blue glass. */
POTIONS.comet = {
  file: 'potion_comet_body',
  eyes: [[0.342, 0.487], [0.607, 0.487]],
  eyeSize: [0.06, 0.07],
  lid: 0x9a8fd0,
  limb: 0x1b2a6b,
  mark: 'star',
  glow: [0x1b2a6b, 0x5b6fe0, 0xfff3b0],
  neck: [0.5, 0.0],
};
/** Charm: a heart-shaped perfume bottle on a thin stem, its eyes closed in a smile. */
POTIONS.charm = {
  file: 'potion_charm_body',
  eyes: [[0.324, 0.563], [0.707, 0.563]],
  eyeSize: [0.075, 0.045],
  lid: 0x9ad8f0,
  limb: 0xc0306a,
  mark: 'drop',
  glow: [0x8a1f4a, 0xff7aa8, 0xffe0ec],
  neck: [0.5, 0.0],
};

Object.assign(REACTION_COLORS, RX);
Object.assign(HIT_TIME, K2_HIT_TIME);
Object.assign(MORE_HITS, K2_HITS);
Object.assign(SHAPES, MARKS);
Object.assign(TEMPERS, K2_TEMPERS);
