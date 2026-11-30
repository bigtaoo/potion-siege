// The winder's key: it sways as the spider scuttles and swings right over with each wind.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { Rig } from './rig';
import { PART, WINDER_RIG, winderWind } from './winder';

/** The winder posed at phase `s` of its scuttle, `jolt` through a wind. */
function wound(s: number, jolt: number): Rig {
  const rig = new Rig(WINDER_RIG, blankTexture(342, 245));
  rig.rest();
  winderWind(rig, s, jolt);
  return rig;
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order', () => {
    const rig = wound(0, 0);
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(WINDER_RIG.parts.length);
  });
});

describe('winderWind', () => {
  it('sways the key twice a stride and leaves the body alone', () => {
    expect(wound(0.3 + Math.PI, 0).pose[PART.ring].rot).toBeCloseTo(wound(0.3, 0).pose[PART.ring].rot, 6);
    expect(Math.abs(wound(0.3, 0).pose[PART.ring].rot)).toBeLessThanOrEqual(0.12);
    expect(wound(0.3, 1).pose[PART.body].rot).toBe(0);
  });

  it('swings the key right over as it winds', () => {
    expect(wound(0.4, 1).pose[PART.ring].rot - wound(0.4, 0).pose[PART.ring].rot).toBeCloseTo(0.35, 6);
  });
});
