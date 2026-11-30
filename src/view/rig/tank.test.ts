// The steam tank's rumble: the turret bounces on the hull with its tread and the two stacks puff
// in turn on the clock, the hull left to enemyPose.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { Rig } from './rig';
import { PART, TANK_RIG, tankRumble } from './tank';

/** The tank posed at phase `s` of its tread, battle time `t`. */
function rumbled(s: number, t: number): Rig {
  const rig = new Rig(TANK_RIG, blankTexture(516, 435));
  rig.rest();
  tankRumble(rig, s, t);
  return rig;
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order, the hull at the root', () => {
    const rig = rumbled(0, 0);
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(TANK_RIG.parts.length);
    expect(TANK_RIG.parts.filter((p) => p.parent === null).map((p) => p.name)).toEqual(['hull']);
  });
});

describe('tankRumble', () => {
  it('only ever lifts the turret off the hull, a little, and rocks it barely', () => {
    for (let s = 0; s < 2 * Math.PI; s += 0.1) {
      const turret = rumbled(s, 0).pose[PART.turret];
      expect(turret.y).toBeLessThanOrEqual(0);
      expect(turret.y).toBeGreaterThanOrEqual(-4);
      expect(Math.abs(turret.rot)).toBeLessThanOrEqual(0.025);
    }
  });

  it('puffs the stacks in turn on the clock, whatever the tread', () => {
    const a = rumbled(0, Math.PI / 12);
    expect(a.pose[PART.stackL].y).toBeCloseTo(-7, 6);
    expect(a.pose[PART.stackR].y).toBeCloseTo(0, 6);
    const b = rumbled(2, 0);
    expect(b.pose[PART.stackL].y).toBeCloseTo(0, 6);
    expect(b.pose[PART.stackR].y).toBeCloseTo(-7, 6);
  });

  it('leaves the hull alone', () => {
    expect(rumbled(1.3, 0.4).pose[PART.hull]).toEqual({ rot: 0, x: 0, y: 0 });
  });
});
