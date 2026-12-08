// The two battle loops: the A-minor march with the brass lead (the first) and the D-minor gallop
// with the horn (the variation, on even stages). Both drive hard; strings and drums fill them out.

import { midi, noise, pluck, rng, tone } from '../dsp';
import { chime, CHORDS, kick, line, melody, pad, snare, timpani, type Song } from '../songKit';

export const BATTLE: Song = {
  bpm: 116,
  chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E', 'Dm', 'Am', 'F', 'G', 'Am', 'F', 'E', 'E'],
  room: [0.9, 0.2],
  render(out, sr, beat) {
    const bar = beat * 4;
    const lead = melody(`
      r:4 | r:4 | r:4 | r:2 E5:.5 F5:.5 G5:1 |
      A5:1.5 E5:.5 A5:1 C6:1 | C6:1.5 A5:.5 F5:2 | G5:1 B5:1 D6:1 B5:1 | G#5:3 E5:1 |
      F5:1.5 A5:.5 D6:2 | C6:1 B5:.5 A5:.5 E5:2 | F5:1 A5:1 C6:1 D6:1 | B5:2 G5:1 B5:1 |
      C6:1.5 B5:.5 A5:1 E6:1 | C6:1 A5:1 F5:1 A5:1 | G#5:1 B5:1 E6:2 | D6:1 B5:1 G#5:1 E5:1`);
    // the violas under the second half of the lead
    const strings = melody(`
      r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 |
      F4:4 | E4:4 | C5:2 A4:2 | B4:2 D5:2 | C5:4 | A4:2 C5:2 | B4:2 G#4:2 | B4:4`);
    const r = rng(77);
    this.chords.forEach((name, i) => {
      const ch = CHORDS[name];
      const t0 = i * bar;
      // a low string pad
      for (const n of ch) {
        tone(out, sr, { at: t0, dur: bar + 0.3, freq: midi(n - 12), wave: 'saw', gain: 0.022, attack: 0.25, decay: 4, cutoff: [900, 700] }, true);
      }
      // a driving bass in eighths, the octave on the offbeats
      for (let k = 0; k < 8; k++) {
        const n = ch[0] - 24 + (k % 2 && k !== 7 ? 12 : 0);
        tone(out, sr, {
          at: t0 + k * beat * 0.5, dur: beat * 0.45, freq: midi(n), wave: 'saw', gain: 0.16, attack: 0.004, decay: 0.12, cutoff: [1300, 300],
        }, true);
      }
      // the lute: sixteenths up and down the chord
      const arp = [ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1]];
      for (let k = 0; k < 16; k++) {
        pluck(out, sr, t0 + k * beat * 0.25, midi(arp[k % arp.length]), 0.45, k % 4 === 0 ? 0.08 : 0.05, 0.7, i * 16 + k, true);
      }
      // drums: kick on one, the and of two and three; a snare on two and four
      for (const b of [0, 1.5, 2]) kick(out, sr, t0 + b * beat, 0.55);
      for (const b of [1, 3]) snare(out, sr, t0 + b * beat, 0.28, 400 + i * 2 + b);
      // clockwork hats: tick-tock eighths, a little swing in the level
      for (let k = 0; k < 8; k++) {
        noise(out, sr, {
          at: t0 + k * beat * 0.5, dur: 0.03, gain: k % 2 ? 0.07 : 0.045, decay: 0.006, band: [k % 2 ? 7000 : 5200], mode: 'hp',
          seed: 500 + Math.floor(r() * 50),
        }, true);
      }
      // a crash and the timpani where each four-bar phrase starts; a timpani pickup at its end
      if (i % 4 === 0) {
        noise(out, sr, { at: t0, dur: 1.4, gain: 0.08, decay: 0.45, band: [6000], mode: 'hp', seed: 600 + i }, true);
        timpani(out, sr, t0, ch[0] - 24, 0.22);
      }
      if (i % 4 === 3) for (const b of [3, 3.5]) timpani(out, sr, t0 + b * beat, ch[0] - 24, 0.14);
    });
    // the brass lead, doubled by a soft square an octave down
    line(out, sr, beat, lead, (at, freq, dur) => ({
      at, dur: dur * 0.95, freq, wave: 'saw', gain: 0.075, attack: 0.025, decay: 1.2, cutoff: [3200, 1500], vib: [5.5, 0.006],
    }));
    line(out, sr, beat, lead, (at, freq, dur) => ({
      at, dur: dur * 0.95, freq: freq / 2, wave: 'square', gain: 0.03, attack: 0.02, decay: 1, cutoff: [1500, 800],
    }));
    line(out, sr, beat, strings, (at, freq, dur) => ({
      at, dur: dur + 0.1, freq, wave: 'saw', gain: 0.035, attack: 0.3, decay: 4, cutoff: [1800, 1200], vib: [5.2, 0.005],
    }));
  },
};

export const BATTLE_2: Song = {
  bpm: 120,
  chords: ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'C', 'A', 'Bb', 'F', 'Gm', 'Dm', 'Bb', 'C', 'A', 'A'],
  room: [0.9, 0.2],
  render(out, sr, beat) {
    const bar = beat * 4;
    const horn = melody(`
      r:4 | r:2 D5:.5 E5:.5 F5:1 | A5:1.5 G5:.5 F5:1 C5:1 | E5:1.5 F5:.5 G5:2 |
      A5:1 D6:1 C6:1 A5:1 | Bb5:1.5 A5:.5 F5:2 | G5:1 E5:1 C5:1 E5:1 | A5:2 E5:1 C#5:1 |
      D5:1.5 F5:.5 Bb5:2 | A5:1 G5:.5 F5:.5 C6:2 | Bb5:1 G5:1 D5:1 G5:1 | F5:1.5 E5:.5 D5:2 |
      F5:1 Bb5:1 D6:2 | C6:1 G5:1 E5:1 G5:1 | A5:1.5 C#6:.5 E6:2 | C#6:1 A5:1 E5:1 C#5:1`);
    const r = rng(91);
    this.chords.forEach((name, i) => {
      const ch = CHORDS[name];
      const t0 = i * bar;
      pad(out, sr, t0, bar + 0.3, ch, { gain: 0.012, wave: 'saw', cutoff: [1000, 700], attack: 0.3 });
      // the gallop: an eighth and two sixteenths on every beat
      for (let b = 0; b < 4; b++) {
        for (const [off, g] of [[0, 0.17], [0.5, 0.12], [0.75, 0.12]]) {
          tone(out, sr, {
            at: t0 + (b + off) * beat, dur: beat * 0.22, freq: midi(ch[0] - 24), wave: 'saw', gain: g, attack: 0.003, decay: 0.08,
            cutoff: [1400, 350],
          }, true);
        }
      }
      // staccato strings on the offbeats
      for (let b = 0; b < 4; b++) {
        for (const n of ch) tone(out, sr, {
          at: t0 + (b + 0.5) * beat, dur: 0.13, freq: midi(n), wave: 'saw', gain: 0.022, attack: 0.006, decay: 0.08, cutoff: [2600, 1400],
        }, true);
      }
      // drums: kick on one and three, snare on two and four, quiet sixteenth hats
      for (const b of [0, 2, 2.75]) kick(out, sr, t0 + b * beat, 0.5);
      for (const b of [1, 3]) snare(out, sr, t0 + b * beat, 0.26, 900 + i * 2 + b);
      for (let k = 0; k < 16; k++) {
        noise(out, sr, {
          at: t0 + k * beat * 0.25, dur: 0.025, gain: k % 4 === 2 ? 0.06 : 0.03, decay: 0.005, band: [8000], mode: 'hp',
          seed: 950 + Math.floor(r() * 40),
        }, true);
      }
      if (i % 4 === 0) {
        noise(out, sr, { at: t0, dur: 1.4, gain: 0.08, decay: 0.45, band: [6000], mode: 'hp', seed: 980 + i }, true);
        timpani(out, sr, t0, ch[0] - 24, 0.2);
      }
      // a timpani roll into the second half and back to the top
      if (i === 7 || i === 15) for (let k = 0; k < 8; k++) timpani(out, sr, t0 + (2 + k * 0.25) * beat, ch[0] - 24, 0.06 + k * 0.015);
      // the bells answer the horn in the second half
      if (i >= 8) for (const b of [0, 2]) chime(out, sr, t0 + b * beat, ch[b ? 1 : 2] + 12, 0.035, 1);
    });
    line(out, sr, beat, horn, (at, freq, dur) => ({
      at, dur: dur * 0.92, freq, wave: 'saw', gain: 0.07, attack: 0.03, decay: 1.4, cutoff: [2400, 1300], vib: [5.2, 0.006],
    }));
    line(out, sr, beat, horn, (at, freq, dur) => ({ at, dur: dur * 0.92, freq: freq / 2, wave: 'tri', gain: 0.05, attack: 0.03, decay: 1.4 }));
  },
};
