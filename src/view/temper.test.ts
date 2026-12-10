// The temperaments: every kind has one of its own, and they really differ.

import { describe, expect, it } from 'vitest';
import { HERO_KINDS } from '../sim/types';
import { CALM, temper } from './temper';

const OWN = ['fire', 'ice', 'metal'] as const;

describe('temper', () => {
  it('gives every kind its own, none of them the shared calm one', () => {
    const seen = new Set(HERO_KINDS.map(temper));
    expect(seen.size).toBe(HERO_KINDS.length);
    expect(seen.has(CALM)).toBe(false);
  });

  it('sets each apart from all the others in how it idles', () => {
    // what you see of it at idle: its fidget, its gaze, whether it floats or hangs its lids
    const sign = (kind: (typeof HERO_KINDS)[number]) => {
      const T = temper(kind);
      return [T.fidget?.move, T.fidget?.alt, T.gaze, T.float > 0, T.droop > 0, T.bob > 0].join();
    };
    expect(new Set(HERO_KINDS.map(sign)).size).toBe(HERO_KINDS.length);
  });

  it('floats the wind, arcane and umbra potions, and hangs the lids of the sly, smug, sleepy, stubborn, aloof, drowsy and coy ones', () => {
    expect(HERO_KINDS.filter((k) => temper(k).float > 0).sort()).toEqual(['arcane', 'umbra', 'wind']);
    expect(HERO_KINDS.filter((k) => temper(k).droop > 0).sort()).toEqual(['amber', 'arcane', 'charm', 'poison', 'stone', 'umbra', 'vine']);
    expect(temper('lightning').glance).toBeLessThan(temper('wind').glance);
    expect(temper('light').roll).toBeLessThan(CALM.roll / 2);
    expect(temper('vine').lag).toBeGreaterThan(CALM.lag * 2);
  });

  it('keeps the calm idle every potion had: its sway, breath, lag and blink', () => {
    expect([CALM.sway, CALM.roll, CALM.breath, CALM.lag, CALM.beat]).toEqual([1.7, 0.04, 3.2, 0.19, 1]);
    expect(1 / CALM.blinkEvery).toBeCloseTo(0.31);
    expect(CALM.blinkLen / CALM.blinkEvery).toBeCloseTo(0.035);
    expect([CALM.fidget, CALM.merge, CALM.win, CALM.bob]).toEqual([null, null, null, 0]);
  });

  it('sways the impatient fire potion fastest and the heavy metal one least', () => {
    const [fire, ice, metal] = OWN.map(temper);
    expect(fire.sway).toBeGreaterThan(CALM.sway);
    expect(ice.sway).toBeLessThan(CALM.sway);
    expect(metal.roll).toBeLessThan(ice.roll);
    expect(fire.bob).toBeGreaterThan(0);
    expect(ice.bob + metal.bob).toBe(0);
    expect(fire.beat).toBeGreaterThan(1);
    expect(metal.beat).toBeLessThan(1);
  });

  it('gives each its own fidget, gaze and blink', () => {
    const [fire, ice, metal] = OWN.map(temper);
    expect([fire.fidget?.move, ice.fidget?.move, metal.fidget?.move]).toEqual(['hops', 'shiver', 'stomp']);
    expect([fire.gaze, ice.gaze, metal.gaze]).toEqual(['dart', 'shy', 'still']);
    // the shy one closes its eyes slowly
    expect(ice.blinkLen).toBeGreaterThan(0.3);
    expect(fire.throw.brow).toBe(-1);
  });

  it('never plays a beat into its next one', () => {
    for (const kind of HERO_KINDS) {
      const T = temper(kind);
      for (const b of [T.fidget, T.win]) if (b) expect(b.len).toBeLessThanOrEqual(b.every);
      expect(T.merge?.len).toBeGreaterThan(0);
      expect(T.blinkLen).toBeLessThan(T.blinkEvery);
    }
  });
});
