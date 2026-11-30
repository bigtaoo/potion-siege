// Each kind of potion's temperament: how it idles, fidgets and reacts, as numbers. The fire potion
// is impatient (quick bouncy hops, darting eyes, an angry brow as it winds up), the ice potion
// calm and shy (near still, slow blinks, eyes down, a shiver now and then), the metal potion heavy
// and steady (slow, hardly swaying, a stomp and a nod). What the numbers do is mood.ts; the kinds
// not given one yet keep the shared idle every potion had before (CALM).

import type { HeroKind } from '../sim/types';

/** A short move of the whole bottle (mood.ts plays it): a few hops, a shiver, a stomp and nod,
 *  a rock from side to side. */
export type Move = 'hops' | 'shiver' | 'stomp' | 'rock';

/** One move played now and then: `every` seconds, `len` seconds long, `amp` how big (a hop's or
 *  stomp's height as a fraction of the bottle, a shiver's or rock's turn against its usual). */
export interface Beat {
  move: Move;
  every: number;
  len: number;
  amp: number;
  /** Eyes shut in a happy arc while it plays. */
  happy?: boolean;
}

/** How its eyes wander at idle: held still ahead, darting about, or shyly down and aside. */
export type Gaze = 'still' | 'dart' | 'shy';

export interface Temper {
  /** Idle sway: rate in radians a second, and how far it rolls, in radians. */
  sway: number;
  roll: number;
  /** Breathing: rate in radians a second, and how deep against the shared depth. */
  breath: number;
  puff: number;
  /** How fast its feet paddle, its arms swing and its mark flickers, against the shared loop. */
  beat: number;
  /** A constant little bounce on the spot: height as a fraction of the bottle, rate in radians a
   *  second (a hop every half turn). */
  bob: number;
  bobRate: number;
  /** Seconds its neck lags its body (rig/bottle.ts). */
  lag: number;
  /** Its own move every few seconds at idle. */
  fidget: Beat | null;
  /** A blink every `blinkEvery` seconds lasting `blinkLen`: a long one closes and opens slowly. */
  blinkEvery: number;
  blinkLen: number;
  gaze: Gaze;
  /** How far its eyes follow the throw's aim, 0 to 1 of the room they have. */
  look: number;
  /** Throwing: its hop, squash and lean against the shared throw; its brow as it winds up (-1
   *  angry, 1 worried); how far its lids drop as it winds up (`squint`) and shut at the release
   *  (`shut`); how far its mouth opens at the release (`shout`). */
  throw: { hop: number; squash: number; lean: number; brow: number; squint: number; shut: number; shout: number };
  /** Its move as it pops out of a merge. */
  merge: Beat | null;
  /** With foes at the wall (`fear` 0-1): a trembling turn in radians, its bounce grown by
   *  `bounce` times, its brow, its eyes grown `wide`, its lids dropped by `squint`. */
  fear: { shake: number; bounce: number; brow: number; wide: number; squint: number };
  /** Its move, over and over, once the battle is won. */
  win: Beat | null;
}

/** The shared idle every potion had before it had a temperament: what the kinds not given one
 *  yet keep, so they look exactly as they did. */
export const CALM: Temper = {
  sway: 1.7,
  roll: 0.04,
  breath: 3.2,
  puff: 1,
  beat: 1,
  bob: 0,
  bobRate: 0,
  lag: 0.19,
  fidget: null,
  blinkEvery: 1 / 0.31,
  blinkLen: 0.035 / 0.31,
  gaze: 'still',
  look: 0,
  throw: { hop: 1, squash: 1, lean: 1, brow: 0, squint: 0, shut: 0, shout: 0 },
  merge: null,
  fear: { shake: 0, bounce: 0, brow: 0, wide: 0, squint: 0 },
  win: null,
};

const FIRE: Temper = {
  sway: 2.6,
  roll: 0.05,
  breath: 4.4,
  puff: 1.1,
  beat: 1.35,
  bob: 0.014,
  bobRate: 9,
  lag: 0.12,
  fidget: { move: 'hops', every: 3.1, len: 0.75, amp: 0.07 },
  blinkEvery: 2.4,
  blinkLen: 0.1,
  gaze: 'dart',
  look: 1,
  throw: { hop: 1.6, squash: 1.3, lean: 1.2, brow: -1, squint: 0, shut: 0, shout: 0.4 },
  merge: { move: 'hops', every: 0, len: 0.8, amp: 0.1, happy: true },
  fear: { shake: 0.012, bounce: 2.5, brow: -1, wide: 0, squint: 0 },
  win: { move: 'hops', every: 0.95, len: 0.8, amp: 0.12, happy: true },
};

const ICE: Temper = {
  sway: 1.0,
  roll: 0.02,
  breath: 2.2,
  puff: 0.7,
  beat: 0.75,
  bob: 0,
  bobRate: 0,
  lag: 0.3,
  fidget: { move: 'shiver', every: 5.3, len: 0.6, amp: 1 },
  blinkEvery: 4.2,
  blinkLen: 0.45,
  gaze: 'shy',
  look: 0.6,
  throw: { hop: 0.6, squash: 0.8, lean: 0.6, brow: 0, squint: 0, shut: 1, shout: 0 },
  merge: { move: 'shiver', every: 0, len: 0.7, amp: 1, happy: true },
  fear: { shake: 0.03, bounce: 0, brow: 0, wide: 0.1, squint: 0 },
  win: { move: 'rock', every: 1.6, len: 1.6, amp: 1, happy: true },
};

const METAL: Temper = {
  sway: 0.8,
  roll: 0.012,
  breath: 1.9,
  puff: 0.6,
  beat: 0.7,
  bob: 0,
  bobRate: 0,
  lag: 0.1,
  fidget: { move: 'stomp', every: 4.6, len: 0.9, amp: 0.035 },
  blinkEvery: 5.5,
  blinkLen: 0.13,
  gaze: 'still',
  look: 0.5,
  throw: { hop: 0.35, squash: 1.15, lean: 0.5, brow: 0, squint: 0.35, shut: 0, shout: 0 },
  merge: { move: 'stomp', every: 0, len: 0.8, amp: 0.05 },
  fear: { shake: 0, bounce: 0, brow: 0, wide: 0, squint: 0.3 },
  win: { move: 'stomp', every: 1.3, len: 0.9, amp: 0.05, happy: true },
};

const TEMPERS: Partial<Record<HeroKind, Temper>> = { fire: FIRE, ice: ICE, metal: METAL };

/** How `kind` carries itself. */
export function temper(kind: HeroKind): Temper {
  return TEMPERS[kind] ?? CALM;
}
