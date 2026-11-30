// The bare gear core's patter: the core hops and rocks twice a stride, and its two clusters of
// legs lift in turn, the one down standing where it stands however the core moves.

import { describe, expect, it } from 'vitest';
import { blankTexture } from '../potionKit';
import { GEAR_CORE_RIG, gearCorePatter, PART } from './gearCore';
import { Rig } from './rig';

/** Where part `i`'s joint stands, in art pixels from the feet, and how far it has turned. */
function joint(rig: Rig, i: number): [number, number, number] {
  let [x, y] = GEAR_CORE_RIG.feet;
  for (let p = GEAR_CORE_RIG.parts[i]; p; p = GEAR_CORE_RIG.parts.find((q) => q.name === p.parent)!) {
    x += p.at[0];
    y += p.at[1];
    if (!p.parent) break;
  }
  const out = { x: 0, y: 0 };
  const along = { x: 0, y: 0 };
  rig.lay();
  rig.carry(i, x, y, out);
  rig.carry(i, x + 1, y, along);
  return [out.x, out.y, Math.atan2(along.y - out.y, along.x - out.x)];
}

/** The core posed at phase `s` of its scurry. */
function pattered(s: number): Rig {
  const rig = new Rig(GEAR_CORE_RIG, blankTexture(475, 487));
  rig.rest();
  gearCorePatter(rig, s);
  return rig;
}

describe('PART', () => {
  it('names the parts the rig data holds, in its order, the body at the root', () => {
    const rig = pattered(0);
    for (const [name, i] of Object.entries(PART)) expect(rig.index(name), name).toBe(i);
    expect(Object.keys(PART)).toHaveLength(GEAR_CORE_RIG.parts.length);
    expect(GEAR_CORE_RIG.parts.filter((p) => p.parent === null).map((p) => p.name)).toEqual(['body']);
  });
});

describe('gearCorePatter', () => {
  const rest = () => {
    const rig = new Rig(GEAR_CORE_RIG, blankTexture(475, 487));
    rig.rest();
    return rig;
  };

  it('lifts one side of legs while the other stays planted, then the other', () => {
    const r = rest();
    const a = pattered(Math.PI / 4);
    const [, ly, lr] = joint(a, PART.legsL);
    expect([ly - joint(r, PART.legsL)[1], lr]).toEqual([expect.closeTo(-14, 6), expect.closeTo(-0.08, 6)]);
    // the side down stands where it stood and as it was drawn, though the core hops and leans
    const [rx, ry, rr] = joint(a, PART.legsR);
    const [rx0, ry0] = joint(r, PART.legsR);
    expect([rx, ry, rr]).toEqual([expect.closeTo(rx0, 6), expect.closeTo(ry0, 6), expect.closeTo(0, 6)]);
    const b = pattered(-Math.PI / 4);
    expect(joint(b, PART.legsR)[1] - joint(r, PART.legsR)[1]).toBeCloseTo(-14, 6);
    expect(joint(b, PART.legsR)[2]).toBeCloseTo(0.08, 6);
    expect(joint(b, PART.legsL).slice(0, 2)).toEqual(joint(r, PART.legsL).slice(0, 2).map((v) => expect.closeTo(v, 6)));
  });

  it('hops the core up each patter and leans it onto the side still down', () => {
    const a = pattered(Math.PI / 4).pose[PART.body];
    expect([a.y, a.rot]).toEqual([expect.closeTo(-18, 6), expect.closeTo(0.06, 6)]);
    expect(pattered(-Math.PI / 4).pose[PART.body].rot).toBeCloseTo(-0.06, 6);
    expect(pattered(0).pose[PART.body].y).toBeCloseTo(0, 6);
  });

  it('patters twice a stride and stands square between patters', () => {
    expect(pattered(0.3 + Math.PI).pose[PART.legsL].y).toBeCloseTo(pattered(0.3).pose[PART.legsL].y, 6);
    for (const bone of pattered(0).pose) expect([bone.x, bone.y, bone.rot]).toEqual([0, 0, 0].map((v) => expect.closeTo(v, 6)));
  });
});
