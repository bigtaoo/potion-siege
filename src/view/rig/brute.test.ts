// The brute's walk: its weight heaves onto each foot in turn, the shoulders roll on the hips, the
// head rides level against both and the fists trail their arms.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { BRUTE_RIG, bruteWalk, PART } from './brute';
import { Rig } from './rig';

/** The brute posed at phase `s` of its walk. */
function walked(s: number): Rig {
  const rig = new Rig(BRUTE_RIG, blankTexture(477, 414));
  rig.rest();
  bruteWalk(rig, s);
  return rig;
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order, the hips at the root', () => {
    const rig = walked(0);
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(BRUTE_RIG.parts.length);
    expect(BRUTE_RIG.parts.filter((p) => p.parent === null).map((p) => p.name)).toEqual(['hips']);
  });
});

describe('bruteWalk', () => {
  it('walks the same way every stride', () => {
    const a = walked(1.1);
    const b = walked(1.1 + 2 * Math.PI);
    a.pose.forEach((bone, i) => {
      expect(b.pose[i].rot).toBeCloseTo(bone.rot, 6);
      expect(b.pose[i].x).toBeCloseTo(bone.x, 6);
      expect(b.pose[i].y).toBeCloseTo(bone.y, 6);
    });
  });

  it('heaves sideways onto one foot, barely rising, and back onto the other', () => {
    const over = walked(Math.PI / 2).pose[PART.hips];
    const back = walked(-Math.PI / 2).pose[PART.hips];
    expect(over.x).toBeCloseTo(9, 6);
    expect(over.y).toBeCloseTo(-5, 6);
    expect(over.rot).toBeGreaterThan(0);
    expect(back.x).toBeCloseTo(-9, 6);
    expect(back.rot).toBeCloseTo(-over.rot, 6);
  });

  it('rolls the shoulders on top of the hips, so it twists further up', () => {
    const rig = walked(Math.PI / 2);
    expect(rig.pose[PART.torso].rot).toBeCloseTo(rig.pose[PART.hips].rot, 6);
    expect(rig.pose[PART.torso].rot).toBeGreaterThan(0);
  });

  it('keeps the head about level against both', () => {
    const rig = walked(Math.PI / 2);
    const turned = rig.pose[PART.hips].rot + rig.pose[PART.torso].rot + rig.pose[PART.head].rot;
    expect(Math.abs(turned)).toBeLessThan(rig.pose[PART.hips].rot);
  });

  it('swings the arms against each other and trails each fist the other way', () => {
    const rig = walked(Math.PI / 2 + 0.3);
    expect(rig.pose[PART.armL].rot).toBeLessThan(rig.pose[PART.armR].rot);
    expect(rig.pose[PART.fistL].rot).toBeGreaterThan(0);
    expect(rig.pose[PART.fistR].rot).toBeCloseTo(-rig.pose[PART.fistL].rot, 6);
  });
});
