// The tripod's walk: three legs step one at a time, never two at once, the jar rising with the one
// that is up and leaning onto the other two; both of its looks are cut alike.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { Rig } from './rig';
import { PART, TRIPOD_BARE_RIG, TRIPOD_RIG, tripodLift, tripodPlanted, tripodWalk } from './tripod';

/** The tripod posed at phase `s` of its walk. */
function walked(s: number): Rig {
  const rig = new Rig(TRIPOD_RIG, blankTexture(318, 487));
  rig.rest();
  tripodWalk(rig, s);
  return rig;
}

/** Where part `i`'s joint stands, in art pixels from the feet, and how far it has turned. */
function joint(rig: Rig, i: number): [number, number, number] {
  // its joint at rest in the art: the feet, and each `at` down the chain to it
  let [x, y] = TRIPOD_RIG.feet;
  for (let p = TRIPOD_RIG.parts[i]; p; p = TRIPOD_RIG.parts.find((q) => q.name === p.parent)!) {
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
  it('names the parts both looks hold, in their order, the jar at the root', () => {
    for (const data of [TRIPOD_RIG, TRIPOD_BARE_RIG]) {
      const rig = new Rig(data, blankTexture(...data.size));
      for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
      expect(Object.keys(PART)).toHaveLength(data.parts.length);
      expect(data.parts.filter((p) => p.parent === null).map((p) => p.name)).toEqual(['top']);
    }
  });
});

describe('tripodLift', () => {
  it('lifts each leg in turn, one at a time, all the way up once a stride', () => {
    for (let s = 0; s < 2 * Math.PI; s += 0.05) {
      const up = [0, 1, 2].filter((i) => tripodLift(s, i) > 0);
      expect(up.length, `${s}`).toBeLessThanOrEqual(1);
    }
    expect(tripodLift(0, 0)).toBeCloseTo(1, 6);
    expect(tripodLift((2 * Math.PI) / 3, 1)).toBeCloseTo(1, 6);
    expect(tripodLift((4 * Math.PI) / 3, 2)).toBeCloseTo(1, 6);
  });
});

describe('tripodPlanted', () => {
  it('stops the stride with all three legs down, near where it was', () => {
    for (const s of [0, 0.4, 1.9, 3.3, 10.2, -2]) {
      const p = tripodPlanted(s);
      expect(Math.abs(p - s)).toBeLessThanOrEqual(Math.PI / 3 + 1e-9);
      for (const i of [0, 1, 2]) expect(tripodLift(p, i)).toBeCloseTo(0, 9);
    }
  });
});

describe('tripodWalk', () => {
  it('rests square with every leg down', () => {
    for (const bone of walked(tripodPlanted(0)).pose) {
      expect(bone.rot).toBeCloseTo(0, 6);
      expect(bone.y).toBeCloseTo(0, 6);
    }
  });

  it('raises the jar with the leg that is up and leans it onto the other two', () => {
    const rig = walked(0);
    const top = rig.pose[PART.top];
    expect(top.y).toBeCloseTo(-12, 6);
    expect(top.rot).toBeCloseTo(0.05, 6);
    const rest = walked(tripodPlanted(0));
    const [lx, ly, lr] = joint(rig, PART.legL);
    const [rx, ry] = joint(rest, PART.legL);
    expect([lx, ly - ry, lr]).toEqual([expect.closeTo(rx, 6), expect.closeTo(-22, 6), expect.closeTo(0.14, 6)]);
    // the two still down stand where they stood and as they were drawn, though the jar leans
    for (const leg of [PART.legM, PART.legR]) {
      const [x, y, r] = joint(rig, leg);
      const [x0, y0] = joint(rest, leg);
      expect([x, y, r], `${leg}`).toEqual([expect.closeTo(x0, 6), expect.closeTo(y0, 6), expect.closeTo(0, 6)]);
    }
  });

  it('leans the other way on the right leg, and not at all on the middle one', () => {
    expect(walked((4 * Math.PI) / 3).pose[PART.top].rot).toBeCloseTo(-0.05, 6);
    expect(walked((2 * Math.PI) / 3).pose[PART.top].rot).toBeCloseTo(0, 6);
  });
});
