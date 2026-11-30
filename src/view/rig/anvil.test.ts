// The anvil on its spring: the head sinks onto the spring as it crouches and springs up off it in
// the air, the hammers rising as it crouches and swinging as it goes; the base stays put.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { ANVIL_RIG, anvilSwing, PART } from './anvil';
import { Rig } from './rig';

/** The anvil posed at phase `s` of its bob, `crouch` and `air` through a leap. */
function sprung(s: number, crouch: number, air: number): Rig {
  const rig = new Rig(ANVIL_RIG, blankTexture(601, 488));
  rig.rest();
  anvilSwing(rig, s, crouch, air);
  return rig;
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order, the base at the root', () => {
    const rig = sprung(0, 0, 0);
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(ANVIL_RIG.parts.length);
    expect(ANVIL_RIG.parts.filter((p) => p.parent === null).map((p) => p.name)).toEqual(['base']);
  });
});

describe('ANVIL_RIG', () => {
  const part = (name: string) => ANVIL_RIG.parts.find((p) => p.name === name)!;

  it('turns each arm with its hand and hammer from the shoulder, one joint for the two', () => {
    for (const side of ['L', 'R']) {
      const arm = part(`arm${side}`);
      expect(arm.parent).toBe(`hammer${side}`);
      expect(arm.at).toEqual([0, 0]);
    }
  });

  it('tucks the foot of the spring under the base, so it never comes off it in the air', () => {
    const spring = part('spring');
    const base = part('base');
    expect(spring.frame[1] + spring.frame[3]).toBeGreaterThanOrEqual(base.frame[1] + 10);
    expect(PART.spring).toBeLessThan(PART.base);
  });
});

describe('anvilSwing', () => {
  it('rests square when still', () => {
    for (const bone of sprung(0, 0, 0).pose) {
      expect(bone.rot).toBeCloseTo(0, 6);
      expect(bone.y).toBeCloseTo(0, 6);
    }
  });

  it('sinks the head onto the spring as it crouches and lifts it off in the air, never moving the base', () => {
    const low = sprung(0, 1, 0);
    expect(low.pose[PART.spring].y + low.pose[PART.head].y).toBeCloseTo(28, 6);
    const high = sprung(0, 0, 1);
    expect(high.pose[PART.spring].y + high.pose[PART.head].y).toBeCloseTo(-10, 6);
    for (const rig of [low, high]) expect(rig.pose[PART.base]).toEqual({ rot: 0, x: 0, y: 0 });
  });

  it('raises both hammers as it crouches and drops them back in the air, mirrored', () => {
    const low = sprung(0, 1, 0);
    expect(low.pose[PART.hammerL].rot).toBeCloseTo(0.3, 6);
    expect(low.pose[PART.hammerR].rot).toBeCloseTo(-0.3, 6);
    const high = sprung(0, 0, 1);
    expect(high.pose[PART.hammerL].rot).toBeCloseTo(-0.2, 6);
    expect(high.pose[PART.hammerR].rot).toBeCloseTo(0.2, 6);
  });

  it('swings both hammers the same way as it goes, and leaves the horns to the head and the arms to their hammers', () => {
    const rig = sprung(Math.PI / 3, 0, 0);
    expect(rig.pose[PART.hammerL].rot).toBeCloseTo(0.08, 6);
    expect(rig.pose[PART.hammerR].rot).toBeCloseTo(0.08, 6);
    for (const part of [PART.hornL, PART.hornLb, PART.hornR, PART.hornRb, PART.armL, PART.armR]) expect(rig.pose[part]).toEqual({ rot: 0, x: 0, y: 0 });
  });
});
