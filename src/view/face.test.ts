// A potion's face: its eyes and mouth posed on its rig, and the lids and brows stroked over them.

import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { drawLids, marksShown, newMarks, poseFace } from './face';
import type { Face } from './mood';
import type { PotionLook } from './potion';
import { Rig, type RigData } from './rig/rig';
import FIRE from './rig/potionFire.json';
import { blankTexture } from './potionKit';

const ART = [204, 268];

function fireRig(): Rig {
  return new Rig(FIRE as RigData, blankTexture(ART[0], ART[1]));
}

function face(over: Partial<Face> = {}): Face {
  return { gx: 0, gy: 0, eye: 1, mouth: 1, lid: 0, happy: false, wink: 0, brow: 0, ...over };
}

describe('poseFace', () => {
  it('slides both eyes together, no further than the tighter of them has room', () => {
    const rig = fireRig();
    const l = rig.index('eyeL');
    const r = rig.index('eyeR');
    const out = { x: 0, y: 0 };
    for (const [gx, gy, side, axis] of [
      [1, 0, 0, 'x'],
      [-1, 0, 2, 'x'],
      [0, 1, 1, 'y'],
      [0, -1, 3, 'y'],
    ] as const) {
      poseFace(rig, face({ gx: gx * 3, gy: gy * 3 }), out);
      const room = Math.min(rig.room(l)[side], rig.room(r)[side]);
      const v = axis === 'x' ? out.x : out.y;
      expect(Math.abs(v)).toBeCloseTo(room * 0.9);
      expect(Math.sign(v)).toBe(gx + gy);
      expect(rig.pose[l][axis]).toBe(v);
      expect(rig.pose[r][axis]).toBe(v);
    }
  });

  it('swells the eyes but never shrinks them, and opens the mouth taller than wide', () => {
    const rig = fireRig();
    const out = { x: 0, y: 0 };
    poseFace(rig, face({ eye: 1.2, mouth: 1.5 }), out);
    expect(rig.pose[rig.index('eyeL')].sx).toBeCloseTo(1.2);
    const mouth = rig.pose[rig.index('mouth')];
    expect(mouth.sy).toBeCloseTo(1.5);
    expect(mouth.sx).toBeCloseTo(1.2);
    poseFace(rig, face({ eye: 0.5, mouth: 0.5 }), out);
    expect(rig.pose[rig.index('eyeR')].sy).toBe(1);
    expect(mouth.sx).toBe(1);
    expect(mouth.sy).toBe(1);
  });

  it('leaves a rig with no face alone', () => {
    const data: RigData = { ...(FIRE as RigData), parts: (FIRE as RigData).parts.filter((p) => !['eyeL', 'eyeR', 'mouth'].includes(p.name)) };
    const rig = new Rig(data, blankTexture(ART[0], ART[1]));
    const out = { x: 5, y: 5 };
    poseFace(rig, face({ gx: 1, gy: 1, mouth: 2 }), out);
    expect(out).toEqual({ x: 0, y: 0 });
  });
});

describe('marksShown', () => {
  it('is nothing to stroke for open eyes with no brow', () => {
    expect(marksShown(newMarks())).toBe(false);
    expect(marksShown({ ...newMarks(), lid: 0.5 })).toBe(true);
    expect(marksShown({ ...newMarks(), happy: true })).toBe(true);
    expect(marksShown({ ...newMarks(), brow: -1 })).toBe(true);
    expect(marksShown({ ...newMarks(), wink: 1 })).toBe(true);
    expect(marksShown({ ...newMarks(), brow: 0.02, eye: 1.3, dx: 2 })).toBe(false);
  });
});

describe('drawLids', () => {
  const look = { body: { width: 204, height: 268 }, eyes: [[0.4, 0.6], [0.6, 0.6]], eyeSize: [0.05, 0.04], lid: 0x335577 } as unknown as PotionLook;
  const at = (fx: number, fy: number): [number, number] => [fx * 100, fy * 100];

  function draw(over: Partial<ReturnType<typeof newMarks>>): Graphics {
    const g = new Graphics();
    drawLids(g, look, 100, { ...newMarks(), ...over }, at, 2, 0x111111);
    return g;
  }

  it('draws nothing with eyes open and no brow', () => {
    expect(draw({}).bounds.width).toBe(0);
  });

  it('covers each eye for a blink, a happy squint or a lid part way down', () => {
    for (const m of [{ lid: 1 }, { happy: true }, { lid: 0.5 }]) {
      const b = draw(m).bounds;
      // over both eyes, at 40 and 60 across
      expect(b.minX).toBeLessThan(40);
      expect(b.maxX).toBeGreaterThan(60);
    }
  });

  it('shuts only the eye on the side it winks', () => {
    const right = draw({ wink: 1 }).bounds;
    expect(right.minX).toBeGreaterThan(50);
    expect(right.maxX).toBeGreaterThan(60);
    const left = draw({ wink: -1 }).bounds;
    expect(left.maxX).toBeLessThan(50);
    expect(left.minX).toBeLessThan(40);
  });

  it('drops a half lid only over the top of the eye', () => {
    const half = draw({ lid: 0.5 }).bounds;
    const full = draw({ lid: 1 }).bounds;
    expect(half.minY).toBeCloseTo(full.minY, 0);
    expect(half.maxY).toBeLessThan(full.maxY);
  });

  it('strokes brows above the eyes, moved with them', () => {
    const b = draw({ brow: -1 }).bounds;
    expect(b.maxY).toBeLessThan(60);
    const moved = draw({ brow: -1, dx: 3, dy: -2 }).bounds;
    expect(moved.minX).toBeCloseTo(b.minX + 3);
    expect(moved.minY).toBeCloseTo(b.minY - 2);
  });

  it('slants an angry brow down to the middle of the face and a worried one up', () => {
    const spy: [number, number][] = [];
    const g = { moveTo: (x: number, y: number) => (spy.push([x, y]), g), lineTo: (x: number, y: number) => (spy.push([x, y]), g), stroke: () => g } as unknown as Graphics;
    drawLids(g, look, 100, { ...newMarks(), brow: -1 }, at, 2, 0);
    // left eye: outer end then inner end
    const [[, outerY], [, innerY]] = spy;
    expect(innerY).toBeGreaterThan(outerY);
    spy.length = 0;
    drawLids(g, look, 100, { ...newMarks(), brow: 1 }, at, 2, 0);
    expect(spy[1][1]).toBeLessThan(spy[0][1]);
  });
});
