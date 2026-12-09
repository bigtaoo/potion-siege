// How S18's three carry themselves (ref/design/s18-units-batch1.md, 一): the tide playful,
// bubbling and snickering; the stone stubborn, brow down, nodding slowly and loath to move; the
// umbra aloof, barely moving, a sidelong look and a slow grin. Told against CALM (temper.ts).

import type { Kind2 } from '../../sim/kinds2Hooks';
import type { Temper } from '../temper';

const TIDE: Temper = {
  sway: 2.4,
  roll: 0.045,
  breath: 3.4,
  puff: 1,
  beat: 1.2,
  bob: 0.006,
  bobRate: 9,
  float: 0,
  floatRate: 0,
  lag: 0.3,
  fidget: { move: 'snicker', every: 3.2, len: 0.8, amp: 1, alt: 'hops' },
  blinkEvery: 2.4,
  blinkLen: 0.1,
  gaze: 'dart',
  glance: 0.8,
  droop: 0,
  look: 0.8,
  throw: { hop: 1, squash: 1.2, lean: 1.1, brow: 0, squint: 0, shut: 0.3, shout: 0.4 },
  merge: { move: 'hops', every: 0, len: 0.6, amp: 0.07, happy: true },
  fear: { shake: 0.012, bounce: 1.2, brow: 0.8, wide: 0.1, squint: 0 },
  win: { move: 'snicker', every: 1, len: 0.8, amp: 1.2, happy: true },
};

const STONE: Temper = {
  sway: 0.5,
  roll: 0.008,
  breath: 1.4,
  puff: 0.5,
  beat: 0.6,
  bob: 0,
  bobRate: 0,
  float: 0,
  floatRate: 0,
  lag: 0.08,
  fidget: { move: 'stomp', every: 6, len: 1.4, amp: 0.03 },
  blinkEvery: 6.5,
  blinkLen: 0.2,
  gaze: 'still',
  glance: 1,
  droop: 0.3,
  look: 0.35,
  throw: { hop: 0.2, squash: 1.25, lean: 0.4, brow: -0.7, squint: 0.4, shut: 0, shout: 0 },
  merge: { move: 'stomp', every: 0, len: 1, amp: 0.04 },
  fear: { shake: 0, bounce: 0, brow: -0.8, wide: 0, squint: 0.5 },
  win: { move: 'stomp', every: 2, len: 1.2, amp: 0.04, happy: true },
};

const UMBRA: Temper = {
  sway: 0.4,
  roll: 0.01,
  breath: 1.2,
  puff: 0.4,
  beat: 0.5,
  bob: 0,
  bobRate: 0,
  float: 0.02,
  floatRate: 1,
  lag: 0.4,
  fidget: { move: 'slink', every: 7, len: 1.8, amp: 0.7, alt: 'snicker' },
  blinkEvery: 5,
  blinkLen: 0.3,
  gaze: 'side',
  glance: 2.8,
  droop: 0.55,
  look: 0.4,
  throw: { hop: 0.3, squash: 0.8, lean: 0.6, brow: -0.3, squint: 0.5, shut: 0, shout: 0 },
  merge: { move: 'slink', every: 0, len: 1.2, amp: 0.8 },
  fear: { shake: 0.005, bounce: 0, brow: -0.2, wide: 0, squint: 0.5 },
  win: { move: 'snicker', every: 2.4, len: 1.4, amp: 0.8 },
};

export const K2_TEMPERS: Record<Kind2, Temper> = { tide: TIDE, stone: STONE, umbra: UMBRA };
