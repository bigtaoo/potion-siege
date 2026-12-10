// S18 batch 2's hits (ref/design/s18-units-batch2.md, 一): amber's resin, the comet's shell, the
// charm's kiss.

import { midi, noise, tone } from './dsp';
import { bell, bubble, type SfxDraw } from './sfxKit';
import type { B2_SFX_IDS } from './sfxMeta';

export const B2_SFX: Record<(typeof B2_SFX_IDS)[number], SfxDraw> = {
  // amber: a light tap on glass, then a sticky little pop as the resin lands
  hitResin: {
    draw(o, sr) {
      bell(o, sr, 0, 93, 0.16, 0.3);
      noise(o, sr, { at: 0, dur: 0.02, gain: 0.2, decay: 0.004, band: [5200], q: 2, seed: 201 });
      bubble(o, sr, 0.06, 180, 0.32, 0.09);
      tone(o, sr, { at: 0.06, dur: 0.12, freq: 320, to: 210, gain: 0.18, attack: 0.004, decay: 0.03, vib: [18, 0.04] });
    },
  },
  // comet: a falling whistle, then a dull thud and a scatter of grit
  hitComet: {
    draw(o, sr) {
      tone(o, sr, { at: 0, dur: 0.2, freq: 1900, to: 600, wave: 'tri', gain: 0.12, attack: 0.03, decay: 0.08 });
      tone(o, sr, { at: 0.18, dur: 0.3, freq: 110, to: 48, gain: 0.55, attack: 0.002, decay: 0.08 });
      noise(o, sr, { at: 0.18, dur: 0.25, gain: 0.35, attack: 0.002, decay: 0.07, band: [700], q: 0.8, seed: 202 });
      noise(o, sr, { at: 0.2, dur: 0.2, gain: 0.08, decay: 0.06, band: [6000], mode: 'hp', seed: 203 });
    },
  },
  // charm: a rising kiss, then a short run up a harp
  hitKiss: {
    draw(o, sr) {
      tone(o, sr, { at: 0, dur: 0.08, freq: 900, to: 1800, gain: 0.22, attack: 0.004, decay: 0.02 });
      noise(o, sr, { at: 0, dur: 0.03, gain: 0.15, decay: 0.006, band: [3600], q: 3, seed: 204 });
      [79, 83, 86, 91].forEach((n, i) => tone(o, sr, { at: 0.08 + i * 0.04, dur: 0.22, freq: midi(n), wave: 'tri', gain: 0.1, attack: 0.002, decay: 0.07 }));
    },
  },
};
