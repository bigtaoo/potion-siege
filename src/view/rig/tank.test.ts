// The steam tank's rumble: the turret bounces on the hull with its tread and the two stacks puff
// in turn on the clock, the hull left to enemyPose.

import { describe, expect, it } from 'vitest';
import type { Enemy } from '../../sim/types';
import { blankTexture } from '../potionKit';
import { Rig } from './rig';
import { PART, TANK_RIG, tankKick, tankRumble } from './tank';

/** The tank posed at phase `s` of its tread, battle time `t`. */
function rumbled(s: number, t: number, kick = 0): Rig {
  const rig = new Rig(TANK_RIG, blankTexture(516, 435));
  rig.rest();
  tankRumble(rig, s, t, kick);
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

  it('throws the turret back off the barrel, up and round, as a shot goes', () => {
    const still = rumbled(1, 0).pose[PART.turret];
    const shot = rumbled(1, 0, 1).pose[PART.turret];
    expect(shot.x - still.x).toBeCloseTo(12, 6);
    expect(shot.y - still.y).toBeCloseTo(-3, 6);
    expect(shot.rot - still.rot).toBeCloseTo(0.05, 6);
  });
});

/** The tank, id 0, so its blow is at phase `t` of its one-second beat. */
const tank = (over: Partial<Enemy> = {}) => ({ id: 0, kind: 'boss', atWall: true, freezeTime: 0, ...over }) as Enemy;

describe('tankKick', () => {
  it('kicks full as the blow lands and dies away before the next', () => {
    expect(tankKick(tank(), 0.7)).toBeCloseTo(1, 6);
    expect(tankKick(tank(), 0.85)).toBeCloseTo(0.25, 6);
    expect(tankKick(tank(), 0.999)).toBeLessThan(0.001);
  });

  it('is still while it rears back', () => {
    for (const t of [0, 0.3, 0.55, 0.69]) expect(tankKick(tank(), t)).toBe(0);
  });

  it('fires only at the wall, and not frozen', () => {
    expect(tankKick(tank({ atWall: false }), 0.7)).toBe(0);
    expect(tankKick(tank({ freezeTime: 10 }), 0.7)).toBe(0);
  });
});
