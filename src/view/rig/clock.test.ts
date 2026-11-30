// The clock's waddle: it snaps over onto one foot, tick, then the other, tock, lifting the foot it
// comes off while the one it stands on stays put.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { CLOCK_RIG, clockWalk, PART } from './clock';
import { Rig } from './rig';

/** The clock posed at phase `s` of its walk. */
function walked(s: number): Rig {
  const rig = new Rig(CLOCK_RIG, blankTexture(322, 497));
  rig.rest();
  clockWalk(rig, s);
  return rig;
}

/** Where part `i`'s joint stands, in art pixels from the feet, and how far it has turned. */
function joint(rig: Rig, i: number): [number, number, number] {
  // its joint at rest in the art: the feet, and each `at` down the chain to it
  let [x, y] = CLOCK_RIG.feet;
  for (let p = CLOCK_RIG.parts[i]; p; p = CLOCK_RIG.parts.find((q) => q.name === p.parent)!) {
    x += p.at[0];
    y += p.at[1];
    if (!p.parent) break;
  }
  const out = { x: 0, y: 0 };
  const along = { x: 0, y: 0 };
  rig.lay();
  rig.carry(i, x, y, out);
  // a point one pixel along the part, carried too, gives its turn
  rig.carry(i, x + 1, y, along);
  return [out.x, out.y, Math.atan2(along.y - out.y, along.x - out.x)];
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order, the case at the root', () => {
    const rig = walked(0);
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(CLOCK_RIG.parts.length);
    expect(CLOCK_RIG.parts.filter((p) => p.parent === null).map((p) => p.name)).toEqual(['case']);
  });
});

describe('clockWalk', () => {
  it('stands square on both feet between steps', () => {
    const rig = walked(Math.PI);
    for (const bone of rig.pose) {
      expect(bone.rot).toBeCloseTo(0, 6);
      expect(bone.y).toBeCloseTo(0, 6);
    }
  });

  it('snaps over rather than sways: most of the lean is in by a quarter of the step', () => {
    expect(walked(Math.PI / 8).pose[PART.case].rot).toBeGreaterThan(0.07 * 0.75);
    expect(walked(Math.PI / 2).pose[PART.case].rot).toBeCloseTo(0.07 * Math.tanh(3), 6);
    expect(walked(-Math.PI / 2).pose[PART.case].rot).toBeCloseTo(-0.07 * Math.tanh(3), 6);
  });

  it('lifts the foot it leans off and keeps the other planted where it stood, flat, as the case leans', () => {
    const rest = walked(Math.PI);
    for (const [s, down, up] of [[Math.PI / 2, PART.footR, PART.footL], [-Math.PI / 2, PART.footL, PART.footR]] as const) {
      const rig = walked(s);
      expect(Math.abs(rig.pose[PART.case].rot)).toBeGreaterThan(0.06);
      const [x, y, r] = joint(rig, down);
      const [x0, y0] = joint(rest, down);
      expect([x, y, r], `${s}`).toEqual([expect.closeTo(x0, 6), expect.closeTo(y0, 6), expect.closeTo(0, 6)]);
      const [ux, uy] = joint(rig, up);
      const [ux0, uy0] = joint(rest, up);
      expect([ux, uy - uy0], `${s}`).toEqual([expect.closeTo(ux0, 6), expect.closeTo(-20, 6)]);
    }
  });
});
