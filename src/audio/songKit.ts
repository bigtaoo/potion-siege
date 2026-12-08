// What the music loops are written with: the chords by name, a melody line from text, and the
// parts every loop shares (pads, bass, drums), each written with wrap-around so a loop's tails
// fall into its start.

import { midi, noise, tone } from './dsp';

/** A chord's three notes, root first, around the octave above middle C. */
export const CHORDS: Record<string, number[]> = {
  C: [60, 64, 67],
  D: [62, 66, 69],
  Dm: [62, 65, 69],
  Em: [64, 67, 71],
  E: [64, 68, 71],
  F: [65, 69, 72],
  G: [67, 71, 74],
  Gm: [67, 70, 74],
  Am: [69, 72, 76],
  A: [69, 73, 76],
  Bb: [70, 74, 77],
  B: [71, 75, 78],
};

/** "E5:1 G5:1.5 r:.5" -> [beat, midi, beats][]; `r` is a rest, `|` a bar line for the eye. */
export function melody(src: string): [number, number, number][] {
  const out: [number, number, number][] = [];
  let beat = 0;
  for (const tok of src.trim().split(/\s+/)) {
    if (tok === '|') continue;
    const [name, len] = tok.split(':');
    const beats = Number(len);
    if (name !== 'r') {
      const m = /^([A-G])([#b]?)(\d)$/.exec(name);
      if (!m) throw new Error(`bad note ${name}`);
      const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C'];
      out.push([beat, 12 * (Number(m[3]) + 1) + step + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), beats]);
    }
    beat += beats;
  }
  return out;
}

export interface Song {
  bpm: number;
  /** One chord a bar, in 4/4. */
  chords: string[];
  /** The room: its size in seconds and how much of it is mixed in. */
  room: [number, number];
  render(out: Float32Array, sr: number, beat: number): void;
}

/** The chord of bar `i`. */
export const chordAt = (song: Song, i: number): number[] => CHORDS[song.chords[i % song.chords.length]];

/** A pad's sound: its level, wave, filter sweep, attack and octave (-12 if left out). */
export interface PadVoice {
  gain: number;
  wave?: 'tri' | 'saw';
  cutoff: [number, number];
  attack?: number;
  octave?: number;
}

/** A soft pad: each chord note doubled and a hair apart, breathing in over the bar. */
export function pad(out: Float32Array, sr: number, t0: number, len: number, ch: number[], o: PadVoice): void {
  for (const n of ch) {
    for (const det of [-0.004, 0.004]) {
      tone(out, sr, {
        at: t0, dur: len, freq: midi(n + (o.octave ?? -12)) * (1 + det), wave: o.wave ?? 'tri', gain: o.gain, attack: o.attack ?? 0.6, decay: 3,
        cutoff: o.cutoff,
      }, true);
    }
  }
}

/** How a line's voice sounds each note: at `at` seconds, `freq` Hz, `dur` seconds long. */
export type Voice = (at: number, freq: number, dur: number) => Parameters<typeof tone>[2];

/** A line of notes on one voice: the lead, a counter-line or a cello. */
export function line(out: Float32Array, sr: number, beat: number, notes: [number, number, number][], voice: Voice): void {
  for (const [b, n, len] of notes) tone(out, sr, voice(b * beat, midi(n), len * beat), true);
}

/** A kick drum: a falling sine thump. */
export const kick = (out: Float32Array, sr: number, at: number, gain: number): void =>
  tone(out, sr, { at, dur: 0.3, freq: 150, to: 45, gain, attack: 0.001, decay: 0.09 }, true);

/** A snare: a band of noise over a short body. */
export function snare(out: Float32Array, sr: number, at: number, gain: number, seed: number): void {
  noise(out, sr, { at, dur: 0.2, gain, decay: 0.05, band: [1900], q: 0.7, seed }, true);
  tone(out, sr, { at, dur: 0.1, freq: 210, to: 160, gain: gain * 0.65, decay: 0.03 }, true);
}

/** A timpani: a low tuned drum with a slow fall. */
export const timpani = (out: Float32Array, sr: number, at: number, note: number, gain: number): void =>
  tone(out, sr, {
    at, dur: 1.2, freq: midi(note), to: midi(note) * 0.97, gain, attack: 0.003, decay: 0.35, partials: [[1.5, 0.35, 1.5], [1.98, 0.2, 2]],
  }, true);

/** A clockwork tick: a short, pitched click. */
export const tick = (out: Float32Array, sr: number, at: number, freq: number, gain: number, seed: number): void =>
  noise(out, sr, { at, dur: 0.02, gain, decay: 0.004, band: [freq], q: 4, seed }, true);

/** A bell, struck. */
export const chime = (out: Float32Array, sr: number, at: number, note: number, gain: number, dur = 1.2): void =>
  tone(out, sr, { at, dur, freq: midi(note), gain, attack: 0.002, decay: dur / 3, partials: [[2.76, 0.3, 3], [5.4, 0.14, 6], [2, 0.2, 1.5]] }, true);
