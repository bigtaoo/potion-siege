// The two endings: a bright C-major fanfare loop on the win screen and a quiet A-minor loop on
// the loss screen. Both are eight bars and loop like the others.

import { midi, noise, pluck, tone } from '../dsp';
import { chime, CHORDS, line, melody, pad, snare, timpani, type Song } from '../songKit';

export const VICTORY: Song = {
  bpm: 100,
  chords: ['C', 'G', 'Am', 'F', 'C', 'F', 'G', 'C'],
  room: [1.2, 0.3],
  render(out, sr, beat) {
    const bar = beat * 4;
    const trumpet = melody(`
      C5:.5 E5:.5 G5:.5 C6:2.5 | B5:1 D6:1 G5:2 | A5:1 C6:1 E6:1.5 D6:.5 | C6:2 A5:1 F5:1 |
      G5:1 E5:1 G5:1 C6:1 | A5:1.5 C6:.5 F6:2 | D6:1 B5:1 G5:1 B5:1 | C6:3 r:1`);
    this.chords.forEach((name, i) => {
      const ch = CHORDS[name];
      const t0 = i * bar;
      pad(out, sr, t0, bar + 0.5, ch, { gain: 0.025, wave: 'saw', cutoff: [1800, 1200], attack: 0.3 });
      // the bass on one and three
      for (const b of [0, 2]) tone(out, sr, { at: t0 + b * beat, dur: beat * 1.8, freq: midi(ch[0] - 24), gain: 0.18, attack: 0.01, decay: 0.8 }, true);
      // the harp runs up the chord in eighths
      const arp = [ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[2] + 12];
      arp.forEach((n, k) => pluck(out, sr, t0 + k * beat * 0.5, midi(n - 12), 1.2, 0.07, 0.6, 2000 + i * 8 + k, true));
      // a march: snare on two and four, a soft kick-timpani on one
      for (const b of [1, 3]) snare(out, sr, t0 + b * beat, 0.16, 2100 + i * 2 + b);
      timpani(out, sr, t0, ch[0] - 24, 0.16);
      // the bells ring the chord on every bar
      chime(out, sr, t0, ch[2] + 12, 0.04, 1.6);
    });
    // the opening snare roll into the fanfare, and the cymbal on it
    for (let k = 0; k < 8; k++) snare(out, sr, (32 - 1 + k / 8) * beat, 0.04 + k * 0.012, 2200 + k);
    noise(out, sr, { at: 0, dur: 2, gain: 0.09, decay: 0.6, band: [6500], mode: 'hp', seed: 2300 }, true);
    line(out, sr, beat, trumpet, (at, freq, dur) => ({
      at, dur: dur * 0.93, freq, wave: 'saw', gain: 0.08, attack: 0.02, decay: 1.4, cutoff: [3600, 1800], vib: [5.8, 0.006],
    }));
    line(out, sr, beat, trumpet, (at, freq, dur) => ({
      at, dur: dur * 0.93, freq: freq * 0.75, wave: 'saw', gain: 0.03, attack: 0.02, decay: 1.4, cutoff: [2400, 1200],
    }));
  },
};

export const DEFEAT: Song = {
  bpm: 70,
  chords: ['Am', 'Dm', 'F', 'E', 'Am', 'Dm', 'E', 'Am'],
  room: [1.6, 0.4],
  render(out, sr, beat) {
    const bar = beat * 4;
    const tune = melody(`
      E5:2 C5:1 A4:1 | F5:2 D5:2 | C5:1.5 A4:.5 F4:2 | G#4:3 r:1 |
      A4:1 C5:1 E5:2 | D5:1.5 F5:.5 A5:2 | G#5:1 B5:1 E5:1 D5:1 | C5:2 A4:2`);
    this.chords.forEach((name, i) => {
      const ch = CHORDS[name];
      const t0 = i * bar;
      pad(out, sr, t0, bar + 1, ch, { gain: 0.028, cutoff: [900, 600], attack: 1.4 });
      // a cello holding the root
      tone(out, sr, {
        at: t0, dur: bar + 0.2, freq: midi(ch[0] - 24), wave: 'saw', gain: 0.05, attack: 0.5, decay: 5, cutoff: [700, 450], vib: [4.5, 0.004],
      }, true);
      // a slow harp, one note a beat
      [ch[0] - 12, ch[1] - 12, ch[2] - 12, ch[1] - 12].forEach((n, k) => pluck(out, sr, t0 + k * beat, midi(n), 2.2, 0.06, 0.3, 2400 + i * 4 + k, true));
    });
    // the tune on a soft celesta, and a far bell where the loop turns
    for (const [b, n, len] of tune) {
      tone(out, sr, {
        at: b * beat, dur: Math.max(1, len * beat + 0.6), freq: midi(n), gain: 0.08, attack: 0.004, decay: 0.6,
        partials: [[2, 0.2, 2], [3.9, 0.08, 4]],
      }, true);
    }
    chime(out, sr, 0, 57, 0.05, 3);
  },
};
