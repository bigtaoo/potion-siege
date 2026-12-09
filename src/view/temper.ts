// Each kind of potion's temperament: how it idles, fidgets and reacts, as numbers. The fire potion
// is impatient (quick bouncy hops, darting eyes, an angry brow as it winds up), the ice potion
// calm and shy (near still, slow blinks, eyes down, a shiver now and then), the metal potion heavy
// and steady (slow, hardly swaying, a stomp and a nod), the lightning potion hyper (twitchy, eyes
// darting), the poison potion sly (lids low, sidelong looks, a slink and a snicker), the wind
// potion airy (floating, a twirl), the light potion proud (upright, a puffed chest and a wink),
// the vine potion lazy (swaying in a breeze, a yawn, its leaf waggling) and the arcane potion
// smug (levitating, lids low, glancing aside). What the numbers do is mood.ts and moves.ts; CALM
// is the shared idle every potion had before.

import type { ByKind } from '../sim/kinds2Hooks';
import type { HeroKind } from '../sim/types';

/** A short move of the whole bottle (moves.ts): a few hops, a shiver, a stomp and nod, a rock
 *  from side to side, a twitch, a twirl, a slink, a puffed chest, a yawn, a snicker, a waggle of
 *  its neck. */
export type Move = 'hops' | 'shiver' | 'stomp' | 'rock' | 'twitch' | 'twirl' | 'slink' | 'puff' | 'yawn' | 'snicker' | 'waggle';

/** One move played now and then: `every` seconds, `len` seconds long, `amp` how big (a hop's or
 *  stomp's height as a fraction of the bottle, a shiver's or rock's turn against its usual). */
export interface Beat {
  move: Move;
  every: number;
  len: number;
  amp: number;
  /** Eyes shut in a happy arc while it plays. */
  happy?: boolean;
  /** Played every other time in place of `move`, as long. */
  alt?: Move;
}

/** How its eyes wander at idle: held still ahead, darting about, sidelong one way or the other,
 *  or shyly down and aside. */
export type Gaze = 'still' | 'dart' | 'side' | 'shy';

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
  /** Hanging off the ground: height as a fraction of the bottle, rising and sinking by a third of
   *  it at `floatRate` radians a second. */
  float: number;
  floatRate: number;
  /** Seconds its neck lags its body (rig/bottle.ts). */
  lag: number;
  /** Its own move every few seconds at idle. */
  fidget: Beat | null;
  /** A blink every `blinkEvery` seconds lasting `blinkLen`: a long one closes and opens slowly. */
  blinkEvery: number;
  blinkLen: number;
  gaze: Gaze;
  /** Seconds a darting or sidelong look is held. */
  glance: number;
  /** How far its lids hang at rest (smug, sly, sleepy), 0-1. Foes at the wall open them. */
  droop: number;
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

/** The shared idle every potion had before it had a temperament: no kind keeps it now, but it is
 *  the plain middle the others are told against. */
export const CALM: Temper = {
  sway: 1.7,
  roll: 0.04,
  breath: 3.2,
  puff: 1,
  beat: 1,
  bob: 0,
  bobRate: 0,
  float: 0,
  floatRate: 0,
  lag: 0.19,
  fidget: null,
  blinkEvery: 1 / 0.31,
  blinkLen: 0.035 / 0.31,
  gaze: 'still',
  glance: 0.7,
  droop: 0,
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
  float: 0,
  floatRate: 0,
  lag: 0.12,
  fidget: { move: 'hops', every: 3.1, len: 0.75, amp: 0.07 },
  blinkEvery: 2.4,
  blinkLen: 0.1,
  gaze: 'dart',
  glance: 0.7,
  droop: 0,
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
  float: 0,
  floatRate: 0,
  lag: 0.3,
  fidget: { move: 'shiver', every: 5.3, len: 0.6, amp: 1 },
  blinkEvery: 4.2,
  blinkLen: 0.45,
  gaze: 'shy',
  glance: 0.7,
  droop: 0,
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
  float: 0,
  floatRate: 0,
  lag: 0.1,
  fidget: { move: 'stomp', every: 4.6, len: 0.9, amp: 0.035 },
  blinkEvery: 5.5,
  blinkLen: 0.13,
  gaze: 'still',
  glance: 0.7,
  droop: 0,
  look: 0.5,
  throw: { hop: 0.35, squash: 1.15, lean: 0.5, brow: 0, squint: 0.35, shut: 0, shout: 0 },
  merge: { move: 'stomp', every: 0, len: 0.8, amp: 0.05 },
  fear: { shake: 0, bounce: 0, brow: 0, wide: 0, squint: 0.3 },
  win: { move: 'stomp', every: 1.3, len: 0.9, amp: 0.05, happy: true },
};

const LIGHTNING: Temper = {
  sway: 3.4,
  roll: 0.035,
  breath: 5.2,
  puff: 1,
  beat: 1.6,
  bob: 0.008,
  bobRate: 14,
  float: 0,
  floatRate: 0,
  lag: 0.08,
  fidget: { move: 'twitch', every: 2.2, len: 0.45, amp: 1 },
  blinkEvery: 1.6,
  blinkLen: 0.07,
  gaze: 'dart',
  glance: 0.35,
  droop: 0,
  look: 1,
  throw: { hop: 1.3, squash: 1.4, lean: 1.3, brow: -0.5, squint: 0, shut: 0, shout: 0.5 },
  merge: { move: 'twitch', every: 0, len: 0.6, amp: 1.4, happy: true },
  fear: { shake: 0.02, bounce: 2, brow: 1, wide: 0.15, squint: 0 },
  win: { move: 'hops', every: 0.6, len: 0.5, amp: 0.08, happy: true },
};

const POISON: Temper = {
  sway: 1.3,
  roll: 0.05,
  breath: 2.6,
  puff: 0.8,
  beat: 0.9,
  bob: 0,
  bobRate: 0,
  float: 0,
  floatRate: 0,
  lag: 0.28,
  fidget: { move: 'slink', every: 4.4, len: 1.3, amp: 1, alt: 'snicker' },
  blinkEvery: 3.5,
  blinkLen: 0.15,
  gaze: 'side',
  glance: 1.8,
  droop: 0.45,
  look: 0.8,
  throw: { hop: 0.8, squash: 1, lean: 0.9, brow: -0.6, squint: 0.6, shut: 0, shout: 0 },
  merge: { move: 'snicker', every: 0, len: 0.9, amp: 1 },
  fear: { shake: 0.01, bounce: 0, brow: -0.6, wide: 0, squint: 0.4 },
  win: { move: 'snicker', every: 1.2, len: 0.9, amp: 1.2 },
};

const WIND: Temper = {
  sway: 2.0,
  roll: 0.06,
  breath: 2.8,
  puff: 1,
  beat: 1.1,
  bob: 0,
  bobRate: 0,
  float: 0.03,
  floatRate: 2.2,
  lag: 0.35,
  fidget: { move: 'twirl', every: 5, len: 0.9, amp: 0.05 },
  blinkEvery: 3,
  blinkLen: 0.12,
  gaze: 'dart',
  glance: 1.3,
  droop: 0,
  look: 0.7,
  throw: { hop: 1.2, squash: 0.9, lean: 1.4, brow: 0, squint: 0, shut: 0, shout: 0.2 },
  merge: { move: 'twirl', every: 0, len: 0.8, amp: 0.08, happy: true },
  fear: { shake: 0.015, bounce: 0, brow: 0.8, wide: 0.1, squint: 0 },
  win: { move: 'twirl', every: 1.4, len: 0.9, amp: 0.08, happy: true },
};

const LIGHT: Temper = {
  sway: 1.2,
  roll: 0.012,
  breath: 2.4,
  puff: 1.4,
  beat: 0.9,
  bob: 0,
  bobRate: 0,
  float: 0,
  floatRate: 0,
  lag: 0.15,
  fidget: { move: 'puff', every: 4.2, len: 1.3, amp: 1 },
  blinkEvery: 3.6,
  blinkLen: 0.12,
  gaze: 'still',
  glance: 0.7,
  droop: 0,
  look: 0.6,
  throw: { hop: 0.9, squash: 1, lean: 0.8, brow: 0, squint: 0, shut: 0, shout: 0.3 },
  merge: { move: 'puff', every: 0, len: 1, amp: 1.2 },
  fear: { shake: 0, bounce: 0, brow: -0.7, wide: 0, squint: 0 },
  win: { move: 'puff', every: 1.5, len: 1.3, amp: 1.2 },
};

const VINE: Temper = {
  sway: 0.9,
  roll: 0.07,
  breath: 1.6,
  puff: 0.9,
  beat: 0.65,
  bob: 0,
  bobRate: 0,
  float: 0,
  floatRate: 0,
  lag: 0.45,
  fidget: { move: 'yawn', every: 6.5, len: 1.8, amp: 1, alt: 'waggle' },
  blinkEvery: 4.8,
  blinkLen: 0.35,
  gaze: 'still',
  glance: 0.7,
  droop: 0.25,
  look: 0.5,
  throw: { hop: 0.7, squash: 0.9, lean: 0.7, brow: 0, squint: 0, shut: 0, shout: 0 },
  merge: { move: 'waggle', every: 0, len: 1, amp: 1, happy: true },
  fear: { shake: 0.01, bounce: 0, brow: 0.6, wide: 0.15, squint: 0 },
  win: { move: 'rock', every: 2, len: 2, amp: 1.2, happy: true },
};

const ARCANE: Temper = {
  sway: 1.1,
  roll: 0.03,
  breath: 2.0,
  puff: 0.8,
  beat: 0.8,
  bob: 0,
  bobRate: 0,
  float: 0.04,
  floatRate: 1.6,
  lag: 0.25,
  fidget: { move: 'rock', every: 5.2, len: 2, amp: 0.6 },
  blinkEvery: 4,
  blinkLen: 0.15,
  gaze: 'side',
  glance: 2.2,
  droop: 0.35,
  look: 0.6,
  throw: { hop: 0.5, squash: 0.8, lean: 0.7, brow: -0.4, squint: 0.3, shut: 0, shout: 0 },
  merge: { move: 'rock', every: 0, len: 0.9, amp: 1, happy: true },
  fear: { shake: 0.008, bounce: 0, brow: 0.6, wide: 0.05, squint: 0 },
  win: { move: 'rock', every: 1.8, len: 1.8, amp: 1, happy: true },
};

/** S18's three come with their chunk (view/kinds2); till then they carry themselves as arcane
 *  (CALM would put its numbers in the main chunk for those few frames). */
export const TEMPERS: ByKind<Temper> = { fire: FIRE, ice: ICE, metal: METAL, lightning: LIGHTNING, poison: POISON, wind: WIND, light: LIGHT, vine: VINE, arcane: ARCANE };

/** How `kind` carries itself. */
export function temper(kind: HeroKind): Temper {
  return TEMPERS[kind] ?? ARCANE;
}
