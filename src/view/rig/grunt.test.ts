// The grunt's walk: the soldier rocks from foot to foot, swings its arms against the rock and
// trails its head and key a beat behind.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { GRUNT_RIG, gruntWalk, PART } from './grunt';
import { Rig } from './rig';

const tex = () => blankTexture(256, 333);

/** The grunt posed at phase `s` of its walk. */
function walked(s: number): Rig {
  const rig = new Rig(GRUNT_RIG, tex());
  rig.rest();
  gruntWalk(rig, s);
  return rig;
}

function expectSamePose(a: Rig, b: Rig): void {
  a.pose.forEach((bone, i) => {
    expect(bone.rot, GRUNT_RIG.parts[i].name).toBeCloseTo(b.pose[i].rot, 6);
    expect(bone.x, GRUNT_RIG.parts[i].name).toBeCloseTo(b.pose[i].x, 6);
    expect(bone.y, GRUNT_RIG.parts[i].name).toBeCloseTo(b.pose[i].y, 6);
  });
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order', () => {
    const rig = new Rig(GRUNT_RIG, tex());
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(GRUNT_RIG.parts.length);
  });
});

describe('the strips riding a part', () => {
  /** The art pixels `name`'s shape draws, as "x,y" in the art. */
  function drawn(name: string): Set<string> {
    const p = GRUNT_RIG.parts.find((q) => q.name === name)!;
    const out = new Set<string>();
    for (const [row, from, to] of p.shape ?? []) for (let x = from; x < to; x++) out.add(`${p.frame[0] + x},${p.frame[1] + row}`);
    return out;
  }
  const has = (set: Set<string>, x: number, y: number) => set.has(`${x},${y}`);

  it('cuts the torso to its own box and the shoulder and hem strips beside the arms, not the arms', () => {
    const torso = drawn('torso');
    expect(has(torso, 130, 220)).toBe(true); // the chest
    expect(has(torso, 50, 180)).toBe(true); // the left shoulder
    expect(has(torso, 220, 180)).toBe(true); // the right shoulder
    expect(has(torso, 30, 270)).toBe(true); // the left hem
    expect(has(torso, 30, 230)).toBe(false); // the left arm under the shoulder
    expect(has(torso, 230, 230)).toBe(false); // the right arm
  });

  it('runs on past the edge of the art, where an elite rim is baked', () => {
    const torso = drawn('torso');
    expect(has(torso, -4, 270)).toBe(true);
    expect(has(torso, 259, 180)).toBe(true);
  });

  it('carries the wrench with the left arm, but not the shoulder beside it', () => {
    const arm = drawn('armL');
    expect(has(arm, 10, 180)).toBe(true);
    expect(has(arm, 30, 230)).toBe(true);
    expect(has(arm, 50, 180)).toBe(false);
  });
});

describe('gruntWalk', () => {
  it('steps the same way every stride', () => {
    expectSamePose(walked(0.4 + 2 * Math.PI), walked(0.4));
  });

  it('swaps which foot lifts half a stride later', () => {
    const now = walked(Math.PI / 2);
    const half = walked(Math.PI / 2 + Math.PI);
    // the lift mirrors; the lean against the rock stays the same way for both legs, so only the
    // lift is compared here
    expect(half.pose[PART.thighR].y).toBeCloseTo(now.pose[PART.thighL].y, 6);
    expect(half.pose[PART.thighR].x).toBeCloseTo(now.pose[PART.thighL].x, 6);
    expect(half.pose[PART.footR].y).toBeCloseTo(now.pose[PART.footL].y, 6);
    expect(half.pose[PART.footR].rot).toBeCloseTo(now.pose[PART.footL].rot, 6);
    expect(half.pose[PART.thighL].y).toBeCloseTo(0, 6);
    expect(half.pose[PART.footL].y).toBeCloseTo(0, 6);
  });

  it('rocks the body onto one foot and up over it', () => {
    const flat = walked(0).pose[PART.torso];
    const over = walked(Math.PI / 2).pose[PART.torso];
    const back = walked(-Math.PI / 2).pose[PART.torso];
    expect(flat.rot).toBeCloseTo(0, 6);
    expect(flat.x).toBeCloseTo(0, 6);
    expect(flat.y).toBeCloseTo(0, 6);
    expect(over.rot).toBeGreaterThan(0);
    expect(over.x).toBeGreaterThan(0);
    expect(over.y).toBeLessThan(0);
    expect(back.rot).toBeCloseTo(-over.rot, 6);
    expect(back.x).toBeCloseTo(-over.x, 6);
    expect(back.y).toBeCloseTo(over.y, 6);
  });

  it('lifts the foot it is coming off and leaves the other planted', () => {
    const rig = walked(Math.PI / 2);
    expect(rig.pose[PART.thighL].y).toBeLessThan(-20);
    expect(rig.pose[PART.footL].y).toBeLessThan(-8);
    expect(rig.pose[PART.footL].rot).toBeLessThan(-0.5);
    // the planted leg only leans back against the rock, it does not rise
    expect(rig.pose[PART.thighR].y).toBeCloseTo(0, 6);
    expect(rig.pose[PART.footR].y).toBeCloseTo(0, 6);
    expect(rig.pose[PART.thighR].rot).toBeCloseTo(-0.07, 6);
  });

  it('keeps both feet down at the moment the weight passes over', () => {
    const rig = walked(0);
    for (const i of [PART.thighL, PART.thighR, PART.footL, PART.footR]) {
      const name = GRUNT_RIG.parts[i].name;
      expect(rig.pose[i].rot, name).toBeCloseTo(0, 6);
      expect(rig.pose[i].x, name).toBeCloseTo(0, 6);
      expect(rig.pose[i].y, name).toBeCloseTo(0, 6);
    }
  });

  it('swings the arms against each other', () => {
    const rig = walked(Math.PI / 2);
    expect(rig.pose[PART.armL].rot).toBeLessThan(0);
    expect(rig.pose[PART.armR].rot).toBeGreaterThan(0);
    // both hold still against the rock, so they swing about a lean, not about nothing
    expect(rig.pose[PART.armL].rot + rig.pose[PART.armR].rot).toBeCloseTo(-2 * 0.07, 6);
  });

  it('trails the head and winds the key, both off the body beat', () => {
    // at the start of a stride the body is flat but the head and the key are still catching up
    const rig = walked(0);
    expect(rig.pose[PART.head].rot).not.toBeCloseTo(0, 3);
    expect(rig.pose[PART.head].y).toBeLessThan(0);
    expect(rig.pose[PART.key].rot).not.toBeCloseTo(0, 3);
    // the key wobbles at twice the pace: it comes round again in half a stride, the head does not
    expect(walked(Math.PI).pose[PART.key].rot).toBeCloseTo(rig.pose[PART.key].rot, 6);
    expect(walked(Math.PI).pose[PART.head].rot).not.toBeCloseTo(rig.pose[PART.head].rot, 3);
  });
});
