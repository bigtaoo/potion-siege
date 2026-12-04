// The eyes and mouth of a rig cut to their shape: each part's runs clip what is drawn of it, the
// parts share one canvas side by side, and with no canvas the rig keeps its plain rectangles.

import { Rectangle, Texture, TextureSource } from 'pixi.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { noCanvas } from '../fakeArt';
import { Rig, type RigData } from './rig';
import { shapedParts, type ShapedPart } from './shaped';

interface Calls {
  rect: number[][];
  draw: number[][];
  canvas: { width: number; height: number };
}

/** A document whose canvas records the rectangles clipped to and the images drawn. */
function recording(): Calls {
  const calls: Calls = { rect: [], draw: [], canvas: { width: 0, height: 0 } };
  const ctx = {
    save() {},
    restore() {},
    beginPath() {},
    clip() {},
    rect: (...a: number[]) => calls.rect.push(a),
    drawImage: (_img: unknown, ...a: number[]) => calls.draw.push(a),
  };
  Object.assign(calls.canvas, { getContext: () => ctx });
  vi.stubGlobal('document', { createElement: () => calls.canvas });
  return calls;
}

function base(): Texture {
  return new Texture({ source: new TextureSource({ width: 200, height: 100 }) });
}

const EYE: ShapedPart = { frame: new Rectangle(10, 20, 8, 6), runs: [[0, 2, 5], [1, 1, 6]], k: 1, padX: 0, padY: 0 };
const MOUTH: ShapedPart = { frame: new Rectangle(40, 50, 12, 4), runs: [[3, 0, 12]], k: 2, padX: 1, padY: 1 };

afterEach(() => vi.unstubAllGlobals());

describe('shapedParts', () => {
  it('clips each part to its runs, side by side on one canvas', () => {
    const calls = recording();
    const tex = shapedParts(base(), [EYE, MOUTH]);
    expect(calls.canvas).toMatchObject({ width: 8 + 2 + 12 + 2, height: 6 });
    // the mouth's runs at 2 texture pixels to an art pixel, inside its 1-pixel rim, after the eye
    expect(calls.rect).toEqual([[2, 0, 3, 1], [1, 1, 5, 1], [10 + 1, 1 + 6, 24, 2]]);
    expect(calls.draw).toEqual([[10, 20, 8, 6, 0, 0, 8, 6], [40, 50, 12, 4, 10, 0, 12, 4]]);
    expect(tex?.map((t) => [t.frame.x, t.frame.width, t.frame.height])).toEqual([[0, 8, 6], [10, 12, 4]]);
    expect(tex?.[0].source).toBe(tex?.[1].source);
  });

  it('gives up where there is no canvas to cut on', () => {
    noCanvas();
    expect(shapedParts(base(), [EYE])).toBeUndefined();
    expect(shapedParts(base(), [])).toBeUndefined();
  });
});

describe('a rig with a shaped part', () => {
  const data: RigData = {
    art: 'x',
    size: [200, 100],
    feet: [100, 100],
    parts: [
      { name: 'bulb', frame: [0, 0, 200, 100], pivot: [100, 100], at: [0, 0], parent: null },
      { name: 'eyeL', frame: [10, 20, 8, 6], pivot: [4, 3], at: [-86, -77], parent: 'bulb', room: [1, 0, 2, 0], shape: [[0, 2, 5]] },
    ],
  };

  it('draws that part off its own canvas, the rest off the art', () => {
    recording();
    const rig = new Rig(data, base());
    const tex = (rig as unknown as { tex: Texture[] }).tex;
    expect(tex[1].source).not.toBe(tex[0].source);
    expect([tex[1].width, tex[1].height]).toEqual([8, 6]);
  });

  it('frees its own canvas when destroyed, never the art it was cut from', () => {
    recording();
    const b = base();
    const rig = new Rig(data, b);
    const tex = (rig as unknown as { tex: Texture[] }).tex;
    const own = vi.spyOn(tex[1].source, 'destroy');
    const art = vi.spyOn(b.source, 'destroy');
    rig.destroy();
    expect(own).toHaveBeenCalledTimes(1);
    expect(art).not.toHaveBeenCalled();
  });

  it('copies it whole where it cannot be cut', () => {
    noCanvas();
    const b = base();
    const tex = (new Rig(data, b) as unknown as { tex: Texture[] }).tex;
    expect(tex[1].source).toBe(b.source);
  });
});
