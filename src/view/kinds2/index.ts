// The view of S18's tide, stone and umbra (ref/design/s18-units-batch1.md, 八), a lazy chunk that
// rides in the army's (view/army imports it): it fills the main chunk's tables as it loads, which
// till then fall back (a plain octagon body, CALM's temperament, a grey reaction ring).

import type { Graphics } from 'pixi.js';
import type { Kind2 } from '../../sim/kinds2Hooks';
import type { ReactionId } from '../../sim/types';
import { POTIONS } from '../art';
import { REACTION_COLORS } from '../battleView/reactionFx';
import { HIT_TIME, MORE_HITS } from '../effects';
import { SHAPES, type Shape } from '../kindMarks';
import { TEMPERS } from '../temper';
import { K2_HIT_TIME, K2_HITS } from './hits';
import { K2_TEMPERS } from './tempers';

const FILL = 0xfff6e0;

/** The colourblind marks: three bubbles, a hexagon, a crescent: unlike the nine older ones. */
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
};

/** The eight reactions' colours: main (ring and name), spark. */
const RX: Partial<Record<ReactionId, readonly [number, number]>> = {
  conduct: [0x5fd6e0, 0xfff07a],
  flashFreeze: [0xbff3ff, 0x1fa3a8],
  overgrow: [0x5cc46a, 0x8fe4ff],
  mud: [0x8a5a35, 0x1fa3a8],
  magma: [0xff6a1f, 0xb5652b],
  sandstorm: [0xe0b483, 0xeafff8],
  eclipse: [0x6a4fd0, 0xfff27a],
  blight: [0x8a4fc0, 0x9be35a],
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

Object.assign(REACTION_COLORS, RX);
Object.assign(HIT_TIME, K2_HIT_TIME);
Object.assign(MORE_HITS, K2_HITS);
Object.assign(SHAPES, MARKS);
Object.assign(TEMPERS, K2_TEMPERS);
