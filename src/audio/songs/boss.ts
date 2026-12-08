// The boss loop: E phrygian at 132, four on the floor, low brass hammering an ostinato, an
// anvil on the offbeats, gears ratcheting in sixteenths, a choir over it and a bell tolling
// every other bar. The brass lead comes in on the fifth bar.

import { midi, noise, rng, tone } from '../dsp';
import { chime, CHORDS, kick, line, melody, snare, tick, timpani, type Song } from '../songKit';

/** An anvil: a hard metal strike with inharmonic partials over a crack of noise. */
function anvil(out: Float32Array, sr: number, at: number, gain: number, seed: number): void {
  tone(out, sr, { at, dur: 0.5, freq: 1180, gain, attack: 0.001, decay: 0.09, partials: [[1.47, 0.6, 1.2], [2.09, 0.45, 1.6], [2.76, 0.3, 2]] }, true);
  noise(out, sr, { at, dur: 0.05, gain: gain * 1.2, decay: 0.01, band: [4500], q: 1.2, seed }, true);
}

export const BOSS: Song = {
  bpm: 132,
  chords: ['Em', 'F', 'Em', 'D', 'Em', 'F', 'D', 'B', 'C', 'D', 'Em', 'Em', 'C', 'D', 'B', 'B'],
  room: [1.1, 0.22],
  render(out, sr, beat) {
    const bar = beat * 4;
    const lead = melody(`
      r:4 | r:4 | r:4 | r:4 |
      E5:1.5 F5:.5 G5:1 E5:1 | F5:1.5 E5:.5 D5:1 C5:1 | A4:1.5 D5:.5 F#5:2 | D#5:3 B4:1 |
      E5:1 G5:1 C6:1.5 B5:.5 | A5:2 F#5:1 D5:1 | G5:1.5 F#5:.5 E5:1 B4:1 | E5:3 r:1 |
      C6:1.5 B5:.5 G5:1 E5:1 | D6:1.5 C6:.5 A5:1 F#5:1 | B5:2 F#5:1 D#5:1 | B5:1 A5:1 F#5:1 D#5:1`);
    const r = rng(131);
    this.chords.forEach((name, i) => {
      const ch = CHORDS[name];
      const t0 = i * bar;
      // the choir: soft triangles an octave up, slow vibrato, swelling over the bar
      for (const n of ch) {
        tone(out, sr, {
          at: t0, dur: bar + 0.4, freq: midi(n), wave: 'tri', gain: 0.022, attack: 0.7, decay: 5, cutoff: [1600, 1100], vib: [4.4, 0.008],
        }, true);
      }
      // the low brass ostinato: root, root, root, the half step above, in eighths
      const steps = [0, 0, 12, 0, 1, 0, 12, 0];
      steps.forEach((s, k) => {
        const n = ch[0] - 24 + s;
        tone(out, sr, {
          at: t0 + k * beat * 0.5, dur: beat * 0.42, freq: midi(n), wave: 'saw', gain: 0.15, attack: 0.006, decay: 0.15, cutoff: [1100, 280],
        }, true);
        tone(out, sr, {
          at: t0 + k * beat * 0.5, dur: beat * 0.42, freq: midi(n - 12), wave: 'square', gain: 0.06, attack: 0.006, decay: 0.15, cutoff: [500, 200],
        }, true);
      });
      // four on the floor; the snare on two and four, doubled on the last bar of a phrase
      for (let b = 0; b < 4; b++) kick(out, sr, t0 + b * beat, 0.6);
      for (const b of i % 4 === 3 ? [1, 3, 3.5] : [1, 3]) snare(out, sr, t0 + b * beat, 0.3, 1300 + i * 3 + b * 2);
      // the anvil on the and of two and four
      for (const b of [1.5, 3.5]) anvil(out, sr, t0 + b * beat, 0.05, 1400 + i * 2 + b);
      // gears ratcheting in sixteenths
      for (let k = 0; k < 16; k++) tick(out, sr, t0 + k * beat * 0.25, k % 2 ? 3100 : 4200, k % 4 === 0 ? 0.05 : 0.03, 1500 + Math.floor(r() * 30));
      // a low bell tolls every other bar; the timpani and a crash every phrase
      if (i % 2 === 0) chime(out, sr, t0, ch[0] - 12, 0.08, 2.4);
      if (i % 4 === 0) {
        timpani(out, sr, t0, ch[0] - 24, 0.25);
        noise(out, sr, { at: t0, dur: 1.6, gain: 0.09, decay: 0.5, band: [5500], mode: 'hp', seed: 1600 + i }, true);
      }
    });
    // the brass lead, doubled an octave down for weight
    line(out, sr, beat, lead, (at, freq, dur) => ({
      at, dur: dur * 0.94, freq, wave: 'saw', gain: 0.07, attack: 0.03, decay: 1.3, cutoff: [2800, 1400], vib: [5.6, 0.007],
    }));
    line(out, sr, beat, lead, (at, freq, dur) => ({
      at, dur: dur * 0.94, freq: freq / 2, wave: 'saw', gain: 0.035, attack: 0.03, decay: 1.3, cutoff: [1400, 700],
    }));
  },
};
