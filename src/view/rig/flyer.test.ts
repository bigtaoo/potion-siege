// The flyer's wingbeat: both wings rise and fall together about their struts, and the shell under
// them swings a beat late.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { FLYER_RIG, flyerFlap, PART } from './flyer';
import { Rig } from './rig';

/** The flyer posed at phase `b` of its wingbeat. */
function flapped(b: number): Rig {
  const rig = new Rig(FLYER_RIG, blankTexture(423, 226));
  rig.rest();
  flyerFlap(rig, b);
  return rig;
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order', () => {
    const rig = flapped(0);
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(FLYER_RIG.parts.length);
  });
});

describe('flyerFlap', () => {
  it('beats both wings together, mirrored about the body', () => {
    const up = flapped(Math.PI / 2);
    expect(up.pose[PART.wingL].rot).toBeCloseTo(0.3, 6);
    expect(up.pose[PART.wingR].rot).toBeCloseTo(-0.3, 6);
    const down = flapped(-Math.PI / 2);
    expect(down.pose[PART.wingL].rot).toBeCloseTo(-0.3, 6);
    expect(down.pose[PART.wingR].rot).toBeCloseTo(0.3, 6);
  });

  it('leaves the body itself to enemyPose, and swings the shell a beat late', () => {
    const rig = flapped(0);
    expect(rig.pose[PART.wingL].rot).toBeCloseTo(0, 6);
    expect(rig.pose[PART.core].y).toBeCloseTo(Math.sin(-0.7) * 3, 6);
    expect(rig.pose[PART.core].rot).toBeLessThan(0);
    for (const v of [rig.pose[PART.body].rot, rig.pose[PART.body].x, rig.pose[PART.body].y]) expect(v).toBe(0);
  });
});
