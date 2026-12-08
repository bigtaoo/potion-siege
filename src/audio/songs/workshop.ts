// The workshop's two loops: the music box over a harp (the first) and the flute over a rocking
// harp (the variation, after a battle). Soft and slow; the clock ticks under both.

import { midi, noise, pluck, tone } from '../dsp';
import { CHORDS, line, melody, pad, tick, type Song } from '../songKit';

export const WORKSHOP: Song = {
  bpm: 80,
  chords: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'Em', 'F', 'C', 'Dm', 'G', 'C', 'G'],
  room: [1.3, 0.35],
  render(out, sr, beat) {
    const bar = beat * 4;
    const tune = melody(`
      E5:1 G5:1 C6:1.5 B5:.5 | A5:2 E5:1 r:1 | F5:1 A5:1 C6:1 A5:1 | G5:3 r:1 |
      E5:1 G5:1 C6:1 D6:1 | E6:1.5 D6:.5 B5:2 | A5:1 C6:1 F5:1 A5:1 | G5:2 B5:1 D6:1 |
      C6:1.5 B5:.5 A5:2 | G5:1 B5:1 E5:2 | F5:1 A5:1 C6:1 F6:1 | E6:2 C6:2 |
      D6:1 C6:1 A5:1 F5:1 | G5:1 B5:1 D6:1 B5:1 | C6:3 r:1 | r:2 G5:1 B5:1`);
    // the second half: a cello under the tune, a long note or two a bar
    const cello = melody(`
      r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 |
      A3:4 | G3:2 B3:2 | A3:2 C4:2 | G3:4 | F3:2 A3:2 | B3:2 D4:2 | C4:2 E4:2 | D4:2 B3:2`);
    this.chords.forEach((name, i) => {
      const ch = CHORDS[name];
      const t0 = i * bar;
      // a warm pad, breathing in and out with each bar
      pad(out, sr, t0, bar + 0.6, ch, { gain: 0.035, cutoff: [1400, 900], attack: 0.9 });
      // a soft bass on beats one and three
      for (const b of [0, 2]) tone(out, sr, { at: t0 + b * beat, dur: beat * 1.9, freq: midi(ch[0] - 24), gain: 0.2, attack: 0.02, decay: 0.9 }, true);
      // the harp: eighths across the chord
      const arp = [ch[0] - 12, ch[2] - 12, ch[1], ch[2] - 12, ch[0], ch[2] - 12, ch[1], ch[2] - 12];
      arp.forEach((n, k) => pluck(out, sr, t0 + k * beat * 0.5, midi(n), 1.6, k % 2 ? 0.09 : 0.12, 0.45, i * 8 + k, true));
    });
    // the music box tune
    for (const [b, n, len] of tune) {
      tone(out, sr, {
        at: b * beat, dur: Math.max(0.8, len * beat + 0.5), freq: midi(n), gain: 0.1, attack: 0.003, decay: 0.45,
        partials: [[2, 0.25, 2], [4.2, 0.12, 4], [6.8, 0.05, 6]],
      }, true);
    }
    line(out, sr, beat, cello, (at, freq, dur) => ({
      at, dur: dur + 0.2, freq, wave: 'saw', gain: 0.045, attack: 0.25, decay: 3, cutoff: [900, 600], vib: [4.8, 0.005],
    }));
    // the workshop clock, quietly, on every beat
    const beats = this.chords.length * 4;
    for (let k = 0; k < beats; k++) tick(out, sr, k * beat, k % 2 ? 1900 : 2600, k % 2 ? 0.04 : 0.055, 300 + (k % 2));
  },
};

export const WORKSHOP_2: Song = {
  bpm: 84,
  chords: ['F', 'C', 'Dm', 'Am', 'Bb', 'F', 'G', 'C', 'F', 'C', 'Dm', 'Am', 'Bb', 'F', 'G', 'C'],
  room: [1.4, 0.35],
  render(out, sr, beat) {
    const bar = beat * 4;
    const flute = melody(`
      A5:1.5 G5:.5 F5:1 C6:1 | E5:2 G5:1 C6:1 | D6:1.5 C6:.5 A5:1 F5:1 | E5:3 r:1 |
      D6:1 F6:1 D6:1 Bb5:1 | C6:1.5 A5:.5 F5:2 | G5:1 B5:1 D6:1 F6:1 | E6:3 r:1 |
      A5:1 C6:1 F6:1.5 E6:.5 | D6:1 C6:1 G5:2 | F5:1 A5:1 D6:1 C6:1 | C6:1.5 B5:.5 A5:2 |
      Bb5:1 D6:1 F6:1 D6:1 | C6:1 A5:1 F5:1 A5:1 | B5:1.5 A5:.5 G5:1 B5:1 | C6:3 r:1`);
    this.chords.forEach((name, i) => {
      const ch = CHORDS[name];
      const t0 = i * bar;
      pad(out, sr, t0, bar + 0.6, ch, { gain: 0.03, cutoff: [1200, 800], attack: 1 });
      // the bass rocks root and fifth
      tone(out, sr, { at: t0, dur: beat * 1.9, freq: midi(ch[0] - 24), gain: 0.18, attack: 0.02, decay: 0.9 }, true);
      tone(out, sr, { at: t0 + 2 * beat, dur: beat * 1.9, freq: midi(ch[2] - 36), gain: 0.15, attack: 0.02, decay: 0.9 }, true);
      // the harp rocks up and back in triplets
      const arp = [ch[0] - 12, ch[1] - 12, ch[2] - 12, ch[0], ch[2] - 12, ch[1] - 12];
      for (let k = 0; k < 12; k++) pluck(out, sr, t0 + (k * beat) / 3, midi(arp[k % arp.length]), 1.4, k % 3 ? 0.07 : 0.1, 0.4, 700 + i * 12 + k, true);
      // a celesta on the bar's first beat, from the second half on
      if (i >= 8) tone(out, sr, {
        at: t0, dur: 1.6, freq: midi(ch[0] + 12), gain: 0.05, attack: 0.002, decay: 0.5, partials: [[2, 0.3, 2], [3.9, 0.1, 4]],
      }, true);
    });
    // the flute: a soft breathy sine with a slow vibrato
    line(out, sr, beat, flute, (at, freq, dur) => ({
      at, dur: dur * 0.96, freq, wave: 'tri', gain: 0.075, attack: 0.06, decay: 2.5, cutoff: [3000, 2200], vib: [5, 0.007],
    }));
    for (const [b, , len] of flute) noise(out, sr, {
      at: b * beat, dur: Math.min(0.25, len * beat), gain: 0.012, attack: 0.02, decay: 0.08, band: [3500], q: 1, seed: 800 + Math.round(b * 2),
    }, true);
    // the clock on one and three, a wood block on two and four
    const beats = this.chords.length * 4;
    for (let k = 0; k < beats; k++) tick(out, sr, k * beat, k % 2 ? 1200 : 2400, k % 2 ? 0.035 : 0.05, 310 + (k % 2));
  },
};
