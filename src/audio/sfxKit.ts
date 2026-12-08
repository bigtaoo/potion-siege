// What the effect recipes share: the spec each sound is made from, and the bell and bubble
// most of them ring with.

import { midi, tone } from './dsp';

export interface SfxSpec {
  /** Seconds. */
  len: number;
  /** Mix level, 0..1. */
  gain: number;
  /** At most this many playing at once; more are dropped. */
  limit: number;
  /** Minimum seconds between two starts. */
  gap: number;
  /** Random pitch spread, as a fraction (0.08: ±8 %). */
  vary: number;
  draw(out: Float32Array, sr: number): void;
}

/** A small bell, struck. */
export const bell = (out: Float32Array, sr: number, at: number, note: number, gain: number, dur = 0.6): void =>
  tone(out, sr, { at, dur, freq: midi(note), gain, attack: 0.002, decay: dur / 3, partials: [[2.76, 0.35, 3], [5.4, 0.18, 6], [2, 0.2, 1.5]] });

/** A bubble: a sine that rises quickly as it pops. */
export const bubble = (out: Float32Array, sr: number, at: number, f: number, gain: number, len = 0.07): void =>
  tone(out, sr, { at, dur: len, freq: f, to: f * 2.2, gain, attack: 0.003, decay: len / 2.5 });
