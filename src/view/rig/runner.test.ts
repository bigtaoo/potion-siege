// The runner's run: it bounds off the ground between steps, kicks the foot it leaves up behind,
// pumps its arms against its legs and lands its big head a beat after its body.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { Rig } from './rig';
import { PART, RUNNER_RIG, runnerWalk } from './runner';

/** The runner posed at phase `s` of its run. */
function ran(s: number): Rig {
  const rig = new Rig(RUNNER_RIG, blankTexture(281, 304));
  rig.rest();
  runnerWalk(rig, s);
  return rig;
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order', () => {
    const rig = ran(0);
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(RUNNER_RIG.parts.length);
  });
});

describe('runnerWalk', () => {
  it('runs the same way every stride', () => {
    const a = ran(0.9);
    const b = ran(0.9 + 2 * Math.PI);
    a.pose.forEach((bone, i) => {
      expect(b.pose[i].rot).toBeCloseTo(bone.rot, 6);
      expect(b.pose[i].x).toBeCloseTo(bone.x, 6);
      expect(b.pose[i].y).toBeCloseTo(bone.y, 6);
    });
  });

  it('is off the ground mid-step and down as the feet pass', () => {
    expect(ran(Math.PI / 2).pose[PART.torso].y).toBeCloseTo(-18, 6);
    expect(ran(-Math.PI / 2).pose[PART.torso].y).toBeCloseTo(-18, 6);
    expect(ran(0).pose[PART.torso].y).toBeCloseTo(0, 6);
  });

  it('kicks one foot up behind and keeps the other down, then swaps', () => {
    const now = ran(Math.PI / 2);
    expect(now.pose[PART.footL].y).toBeCloseTo(-26, 6);
    expect(now.pose[PART.footL].rot).toBeCloseTo(-0.5, 6);
    expect(now.pose[PART.footR].y).toBeCloseTo(0, 6);
    const half = ran(Math.PI / 2 + Math.PI);
    expect(half.pose[PART.footR].y).toBeCloseTo(-26, 6);
    expect(half.pose[PART.footL].y).toBeCloseTo(0, 6);
  });

  it('pumps the arms against each other about the lean', () => {
    const rig = ran(Math.PI / 2);
    expect(rig.pose[PART.armL].rot).toBeLessThan(0);
    expect(rig.pose[PART.armR].rot).toBeGreaterThan(0);
    expect(rig.pose[PART.armL].rot + rig.pose[PART.armR].rot).toBeCloseTo(-2 * 0.05, 6);
  });

  it('lands the head after the body', () => {
    // the body is down and level, the head is still coming down
    const rig = ran(0);
    expect(rig.pose[PART.torso].rot).toBeCloseTo(0, 6);
    expect(rig.pose[PART.head].y).toBeLessThan(0);
    expect(rig.pose[PART.head].rot).not.toBeCloseTo(0, 3);
  });
});
