// The later effects: the hits of the light, mercury and thorn potions, and the reward sounds
// (a chest opening, an upgrade, an unlock, a star dropping onto the result board).

import { midi, noise, pluck, rng, tone } from './dsp';
import { bell, bubble, type SfxSpec } from './sfxKit';

export const MORE_SFX_IDS = ['hitLight', 'hitMetal', 'hitVine', 'chestOpen', 'upgrade', 'unlock', 'star'] as const;

export const MORE_SFX: Record<(typeof MORE_SFX_IDS)[number], SfxSpec> = {
  // light: a bright glassy ting with a shimmer rising off it
  hitLight: {
    len: 0.32, gain: 0.19, limit: 3, gap: 0.04, vary: 0.1,
    draw(o, sr) {
      tone(o, sr, { at: 0, dur: 0.3, freq: 1760, to: 2100, gain: 0.3, attack: 0.002, decay: 0.07, partials: [[2.01, 0.3, 2], [3.02, 0.12, 3]] });
      tone(o, sr, { at: 0.02, dur: 0.22, freq: 2640, to: 3520, wave: 'tri', gain: 0.1, attack: 0.01, decay: 0.06, vib: [30, 0.01] });
      noise(o, sr, { at: 0, dur: 0.25, gain: 0.12, attack: 0.02, decay: 0.07, band: [9000], mode: 'hp', flutter: [24, 0.5], seed: 101 });
    },
  },
  // mercury: a heavy liquid-metal plink, the drop wobbling as it lands
  hitMetal: {
    len: 0.34, gain: 0.24, limit: 3, gap: 0.045, vary: 0.1,
    draw(o, sr) {
      tone(o, sr, {
        at: 0, dur: 0.3, freq: 660, to: 520, gain: 0.35, attack: 0.001, decay: 0.06, vib: [22, 0.03],
        partials: [[2.4, 0.45, 3], [3.9, 0.25, 5], [5.6, 0.12, 7]],
      });
      bubble(o, sr, 0.015, 240, 0.3, 0.09);
      noise(o, sr, { at: 0, dur: 0.03, gain: 0.3, decay: 0.006, band: [2800], q: 1.4, seed: 102 });
    },
  },
  // thorns: a whip of a vine through the air and the snap of a thorn going in
  hitVine: {
    len: 0.28, gain: 0.23, limit: 3, gap: 0.045, vary: 0.12,
    draw(o, sr) {
      noise(o, sr, { at: 0, dur: 0.12, gain: 0.6, attack: 0.03, decay: 0.05, band: [3800, 1400], q: 1.3, seed: 103 });
      noise(o, sr, { at: 0.1, dur: 0.025, gain: 0.7, decay: 0.005, band: [2200], q: 0.9, seed: 104 });
      tone(o, sr, { at: 0.1, dur: 0.09, freq: 480, to: 300, gain: 0.3, attack: 0.001, decay: 0.02 });
      const r = rng(105);
      for (let i = 0; i < 4; i++) noise(o, sr, { at: 0.13 + r() * 0.1, dur: 0.012, gain: 0.18, decay: 0.003, band: [1500 + r() * 1500], q: 2, seed: 106 + i });
    },
  },
  // a reward chest opens: the latch clicks, the lid creaks up, light pours out in a rising swell
  chestOpen: {
    len: 1.9, gain: 0.6, limit: 1, gap: 0.5, vary: 0,
    draw(o, sr) {
      noise(o, sr, { at: 0, dur: 0.02, gain: 0.5, decay: 0.004, band: [3000], q: 2, seed: 110 });
      noise(o, sr, { at: 0.05, dur: 0.025, gain: 0.4, decay: 0.005, band: [1800], q: 2, seed: 111 });
      for (let i = 0; i < 16; i++) noise(o, sr, { at: 0.12 + i * 0.02, dur: 0.022, gain: 0.2, decay: 0.006, band: [420 + i * 30], q: 7, seed: 112 + i });
      tone(o, sr, { at: 0.46, dur: 0.14, freq: 180, to: 640, gain: 0.35, decay: 0.04 });
      noise(o, sr, { at: 0.46, dur: 0.9, gain: 0.09, attack: 0.25, decay: 0.4, band: [2000, 7000], q: 0.8, seed: 130 });
      for (const n of [72, 76, 79]) tone(o, sr, { at: 0.48, dur: 1.3, freq: midi(n), wave: 'tri', gain: 0.07, attack: 0.3, decay: 0.8, vib: [5, 0.006] });
      [79, 84, 88, 91, 96, 100].forEach((n, i) => bell(o, sr, 0.5 + i * 0.07, n, 0.14, 0.8));
      for (let i = 0; i < 6; i++) pluck(o, sr, 0.5 + i * 0.07, midi([67, 72, 76, 79, 84, 88][i]), 0.7, 0.14, 0.75, 140 + i);
    },
  },
  // an upgrade: two hammer strikes on the anvil, then the part glows up in a rising run
  upgrade: {
    len: 1.1, gain: 0.55, limit: 1, gap: 0.2, vary: 0.02,
    draw(o, sr) {
      for (const [at, g] of [[0, 0.4], [0.16, 0.5]] as const) {
        tone(o, sr, { at, dur: 0.35, freq: 880, gain: g, attack: 0.001, decay: 0.07, partials: [[1.47, 0.6, 1.2], [2.09, 0.4, 1.6], [2.76, 0.25, 2]] });
        noise(o, sr, { at, dur: 0.04, gain: g * 0.8, decay: 0.008, band: [4200], q: 1.2, seed: 150 + Math.round(at * 100) });
      }
      [72, 76, 79, 84].forEach((n, i) => {
        bell(o, sr, 0.36 + i * 0.07, n, 0.16, 0.6);
        tone(o, sr, { at: 0.36 + i * 0.07, dur: 0.16, freq: midi(n), wave: 'tri', gain: 0.1, decay: 0.07 });
      });
      noise(o, sr, { at: 0.36, dur: 0.6, gain: 0.05, attack: 0.1, decay: 0.25, band: [8000], mode: 'hp', seed: 160 });
    },
  },
  // an unlock: a key turns in the lock, then a chord rings open over a low swell
  unlock: {
    len: 1.5, gain: 0.58, limit: 1, gap: 0.4, vary: 0,
    draw(o, sr) {
      for (let i = 0; i < 3; i++) noise(o, sr, { at: i * 0.06, dur: 0.018, gain: 0.35, decay: 0.004, band: [2400 - i * 300], q: 3, seed: 170 + i });
      tone(o, sr, { at: 0.2, dur: 0.06, freq: 300, to: 180, gain: 0.35, attack: 0.001, decay: 0.015 });
      tone(o, sr, { at: 0.22, dur: 1.2, freq: midi(48), wave: 'saw', gain: 0.1, attack: 0.25, decay: 0.7, cutoff: [400, 1600] });
      for (const n of [72, 76, 79, 84]) bell(o, sr, 0.26, n, 0.12, 1.1);
      tone(o, sr, { at: 0.3, dur: 1, freq: midi(91), gain: 0.05, decay: 0.4, vib: [7, 0.01] });
    },
  },
  // a star drops onto the result board: a soft thump and a bright chime (starCue raises it
  // for the second and third)
  star: {
    len: 0.9, gain: 0.5, limit: 2, gap: 0.12, vary: 0,
    draw(o, sr) {
      tone(o, sr, { at: 0, dur: 0.18, freq: 160, to: 70, gain: 0.45, attack: 0.002, decay: 0.05 });
      noise(o, sr, { at: 0, dur: 0.05, gain: 0.2, decay: 0.012, band: [900], q: 1, seed: 180 });
      bell(o, sr, 0.01, 88, 0.22, 0.8);
      bell(o, sr, 0.05, 95, 0.12, 0.7);
      noise(o, sr, { at: 0.02, dur: 0.4, gain: 0.05, decay: 0.15, band: [9000], mode: 'hp', seed: 181 });
    },
  },
};
