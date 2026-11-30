// The cutout rig: that it cuts the parts out where the data says, hangs them off one another's
// joints, and at rest stands them exactly where the one whole picture stood.

import { Rectangle, type Sprite, Texture, TextureSource } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { SpriteLayer } from '../art';
import { BRUTE_RIG } from './brute';
import { FLYER_RIG } from './flyer';
import { GRUNT_RIG } from './grunt';
import ARCANE from './potionArcane.json';
import FIRE from './potionFire.json';
import ICE from './potionIce.json';
import LIGHT from './potionLight.json';
import LIGHTNING from './potionLightning.json';
import METAL from './potionMetal.json';
import POISON from './potionPoison.json';
import VINE from './potionVine.json';
import WIND from './potionWind.json';
import { type Body, Rig, type RigData, rigFits, rigHas } from './rig';
import { RUNNER_RIG } from './runner';
import { WINDER_RIG } from './winder';

/** A figure 100x200: a body standing on the feet, a head hung 140 above its joint. */
const DATA: RigData = {
  art: 'test',
  size: [100, 200],
  feet: [50, 200],
  parts: [
    { name: 'head', frame: [30, 0, 40, 60], pivot: [20, 60], at: [0, -140], parent: 'body' },
    { name: 'body', frame: [20, 60, 60, 140], pivot: [30, 140], at: [0, 0], parent: null },
  ],
};
const HEAD = 0;
const BODY = 1;

/** The art on its own, `k` texture pixels to the art pixel. */
function raw(k = 1): Texture {
  return new Texture({ source: new TextureSource({ width: 100 * k, height: 200 * k }) });
}

/** A baked look: the art in a sheet at (`fx`, `fy`), with `pad` of rim spilling all round it. */
function baked(pad: number, fx = 5, fy = 7): Texture {
  const size = { width: 100 + pad * 2, height: 200 + pad * 2 };
  return new Texture({
    source: new TextureSource({ width: 512, height: 512 }),
    frame: new Rectangle(fx, fy, size.width, size.height),
    orig: new Rectangle(0, 0, 100, 200),
    trim: new Rectangle(-pad, -pad, size.width, size.height),
  });
}

const STAND: Body = { x: 0, y: 0, h: 200, rot: 0, sx: 1, sy: 1 };

/** The sprites `rig` puts into a fresh layer, in drawing order. */
function drawn(rig: Rig, body: Partial<Body> = {}, alpha?: number, tint?: number): Sprite[] {
  const layer = new SpriteLayer();
  layer.begin();
  rig.draw(layer, { ...STAND, ...body }, alpha, tint);
  layer.end();
  return layer.children as Sprite[];
}

const frameOf = (s: Sprite) => [s.texture.frame.x, s.texture.frame.y, s.texture.frame.width, s.texture.frame.height];

describe('Rig', () => {
  it('cuts each part out of the art where the data says, its joint on the anchor', () => {
    const parts = drawn(new Rig(DATA, raw()));
    expect(frameOf(parts[HEAD])).toEqual([30, 0, 40, 60]);
    expect(frameOf(parts[BODY])).toEqual([20, 60, 60, 140]);
    expect([parts[HEAD].anchor.x, parts[HEAD].anchor.y]).toEqual([0.5, 1]);
    expect([parts[BODY].anchor.x, parts[BODY].anchor.y]).toEqual([0.5, 1]);
  });

  it('shares the one texture: a rig is no new image', () => {
    const tex = raw();
    for (const s of drawn(new Rig(DATA, tex))) expect(s.texture.source).toBe(tex.source);
  });

  it('stands each part at its joint, the figure on its feet', () => {
    const parts = drawn(new Rig(DATA, raw()), { x: 300, y: 700 });
    expect([parts[BODY].x, parts[BODY].y]).toEqual([300, 700]);
    expect([parts[HEAD].x, parts[HEAD].y]).toEqual([300, 560]);
    expect(parts[HEAD].scale.x).toBeCloseTo(1, 6);
  });

  it('scales the whole figure to the height it is drawn', () => {
    const parts = drawn(new Rig(DATA, raw()), { h: 100 });
    expect([parts[HEAD].x, parts[HEAD].y]).toEqual([0, -70]);
    expect(parts[HEAD].scale.x).toBeCloseTo(0.5, 6);
  });

  it('squashes the joints with the figure', () => {
    const parts = drawn(new Rig(DATA, raw()), { sx: 0.5, sy: 1.2 });
    expect([parts[HEAD].x, parts[HEAD].y]).toEqual([0, -168]);
    expect(parts[HEAD].scale.x).toBeCloseTo(0.5, 6);
    expect(parts[HEAD].scale.y).toBeCloseTo(1.2, 6);
  });

  it('cuts at the texture scale but keeps the joints in art pixels', () => {
    const parts = drawn(new Rig(DATA, raw(2)));
    expect(frameOf(parts[HEAD])).toEqual([60, 0, 80, 120]);
    expect([parts[HEAD].x, parts[HEAD].y]).toEqual([0, -140]);
    expect(parts[HEAD].scale.x).toBeCloseTo(0.5, 6);
  });

  it('takes a rim of a baked look with every part, and stands it where the raw art stood', () => {
    const pad = 10;
    const parts = drawn(new Rig(DATA, baked(pad)));
    // the art starts at (15, 17) in the sheet: the part's box, one rim wider all round
    expect(frameOf(parts[HEAD])).toEqual([35, 7, 60, 80]);
    expect(frameOf(parts[BODY])).toEqual([25, 67, 80, 160]);
    expect(parts[HEAD].anchor.x).toBeCloseTo(30 / 60, 6);
    expect(parts[HEAD].anchor.y).toBeCloseTo(70 / 80, 6);
    expect([parts[HEAD].x, parts[HEAD].y]).toEqual([0, -140]);
  });

  it('turns a part about its joint and carries what hangs off it', () => {
    const rig = new Rig(DATA, raw());
    rig.pose[BODY].rot = Math.PI / 2;
    const parts = drawn(rig);
    expect(parts[HEAD].x).toBeCloseTo(140, 6);
    expect(parts[HEAD].y).toBeCloseTo(0, 6);
    expect(parts[HEAD].rotation).toBeCloseTo(Math.PI / 2, 6);
    expect([parts[BODY].x, parts[BODY].y]).toEqual([0, 0]);
  });

  it('moves a part off its rest without turning what hangs off it', () => {
    const rig = new Rig(DATA, raw());
    rig.pose[BODY].x = 10;
    rig.pose[BODY].y = -4;
    const parts = drawn(rig);
    expect([parts[BODY].x, parts[BODY].y]).toEqual([10, -4]);
    expect([parts[HEAD].x, parts[HEAD].y]).toEqual([10, -144]);
    expect(parts[HEAD].rotation).toBe(0);
  });

  it('leans the whole figure about its feet', () => {
    const parts = drawn(new Rig(DATA, raw()), { rot: Math.PI / 2, x: 5, y: 9 });
    expect(parts[HEAD].x).toBeCloseTo(145, 6);
    expect(parts[HEAD].y).toBeCloseTo(9, 6);
    expect(parts[HEAD].rotation).toBeCloseTo(Math.PI / 2, 6);
  });

  it('puts the pose back', () => {
    const rig = new Rig(DATA, raw());
    rig.pose[BODY].rot = 1;
    rig.pose[HEAD].x = 3;
    rig.rest();
    expect(rig.pose).toEqual([
      { rot: 0, x: 0, y: 0 },
      { rot: 0, x: 0, y: 0 },
    ]);
  });

  it('fades and tints the whole figure', () => {
    const parts = drawn(new Rig(DATA, raw()), {}, 0.4, 0x884422);
    for (const s of parts) {
      expect(s.alpha).toBe(0.4);
      expect(s.tint).toBe(0x884422);
    }
  });

  it('knows its parts by name, and has none by any other', () => {
    const rig = new Rig(DATA, raw());
    expect(rig.index('head')).toBe(HEAD);
    expect(rig.index('body')).toBe(BODY);
    expect(rig.index('tail')).toBe(-1);
  });

  it('gives the art its own size', () => {
    const rig = new Rig(DATA, raw(3));
    expect([rig.width, rig.height]).toEqual([100, 200]);
  });

  describe('carry', () => {
    const out = { x: 0, y: 0 };

    it('measures a point of the art from the feet while the rig is at rest', () => {
      const rig = new Rig(DATA, raw());
      drawn(rig);
      rig.carry(rig.index('head'), 50, 0, out);
      expect(out).toEqual({ x: 0, y: -200 });
      rig.carry(rig.index('body'), 20, 200, out);
      expect(out).toEqual({ x: -30, y: 0 });
    });

    it('takes the point along when the part it rides has turned', () => {
      const rig = new Rig(DATA, raw());
      rig.pose[BODY].rot = Math.PI / 2;
      drawn(rig);
      rig.carry(rig.index('head'), 50, 0, out);
      expect(out.x).toBeCloseTo(200, 6);
      expect(out.y).toBeCloseTo(0, 6);
    });
  });

  describe('spot and turn', () => {
    const out = { x: 0, y: 0 };

    it('stands a point of the art where the figure is drawn, scaled, squashed and turned', () => {
      const rig = new Rig(DATA, raw());
      drawn(rig);
      rig.spot(HEAD, 50, 0, { ...STAND, x: 300, y: 700 }, out);
      expect(out).toEqual({ x: 300, y: 500 });
      rig.spot(BODY, 20, 200, { ...STAND, h: 100, sx: 2 }, out);
      expect(out).toEqual({ x: -30, y: 0 });
      rig.spot(HEAD, 50, 0, { ...STAND, rot: Math.PI / 2 }, out);
      expect(out.x).toBeCloseTo(200, 6);
      expect(out.y).toBeCloseTo(0, 6);
    });

    it('turns each part as far as it and every part it hangs off have turned', () => {
      const rig = new Rig(DATA, raw());
      rig.pose[BODY].rot = 0.3;
      rig.pose[HEAD].rot = 0.2;
      drawn(rig);
      expect(rig.turn(BODY)).toBeCloseTo(0.3, 9);
      expect(rig.turn(HEAD)).toBeCloseTo(0.5, 9);
    });
  });

  describe('ride', () => {
    const out = { x: 0, y: 0, rot: 0 };

    it('stands the art in one piece where it was drawn while the figure is at rest', () => {
      const rig = new Rig(DATA, raw());
      rig.ride(out);
      expect(out).toEqual({ x: 0, y: 0, rot: 0 });
    });

    it('carries it with the root part, before anything is drawn, but not with a limb', () => {
      const rig = new Rig(DATA, raw());
      rig.pose[HEAD].rot = 0.4;
      rig.pose[BODY].x = 5;
      rig.pose[BODY].y = -8;
      rig.pose[BODY].rot = 0.1;
      rig.ride(out);
      expect(out.x).toBeCloseTo(5, 6);
      expect(out.y).toBeCloseTo(-8, 6);
      expect(out.rot).toBeCloseTo(0.1, 6);
    });

    it('swings the feet out about a root that turns on a joint above them', () => {
      const high: RigData = { ...DATA, parts: DATA.parts.map((p) => (p.parent ? p : { ...p, at: [0, -100] as [number, number] })) };
      const rig = new Rig(high, raw());
      rig.pose[BODY].rot = Math.PI / 2;
      rig.ride(out);
      // the feet hung 100 under the joint; turned a quarter clockwise they stand 100 to its left
      expect(out.x).toBeCloseTo(-100, 6);
      expect(out.y).toBeCloseTo(-100, 6);
      expect(out.rot).toBeCloseTo(Math.PI / 2, 6);
    });
  });

  describe('plant', () => {
    /** A third part on the head, to see a foot planted two joints down from the root. */
    const TALL: RigData = {
      ...DATA,
      parts: [...DATA.parts, { name: 'hat', frame: [40, 0, 20, 10], pivot: [10, 10], at: [0, -50], parent: 'head' }],
    };
    const HAT = 2;

    it('stands a part where it rests, lifted and turned as asked, however its parents moved', () => {
      const rig = new Rig(TALL, raw());
      rig.pose[BODY].x = 7;
      rig.pose[BODY].rot = 0.3;
      rig.pose[HEAD].rot = -0.5;
      rig.plant(HAT, 4, 0.2);
      rig.lay();
      const out = { x: 0, y: 0 };
      // its joint at rest stood 190 over the feet
      rig.carry(HAT, 50, 10, out);
      expect([out.x, out.y]).toEqual([expect.closeTo(0, 6), expect.closeTo(-194, 6)]);
      expect(rig.pose[HAT].rot + 0.3 - 0.5).toBeCloseTo(0.2, 6);
    });

    it('works from its parents as posed now, not from the last time the rig was laid out', () => {
      const rig = new Rig(TALL, raw());
      rig.lay();
      rig.pose[BODY].y = -20;
      rig.plant(HAT, 0, 0);
      expect(rig.pose[HAT].y).toBeCloseTo(20, 6);
    });
  });

  describe('sag', () => {
    it('is 1 at rest, less as the part sinks toward the feet, as the root carries it too', () => {
      const rig = new Rig(DATA, raw());
      expect(rig.sag(HEAD)).toBeCloseTo(1, 6);
      rig.pose[HEAD].y = 50;
      expect(rig.sag(HEAD)).toBeCloseTo(0.75, 6);
      rig.pose[BODY].y = -30;
      expect(rig.sag(HEAD)).toBeCloseTo(0.75, 6);
      rig.pose[HEAD].y = -20;
      expect(rig.sag(HEAD)).toBeCloseTo(1.1, 6);
    });
  });

  it('squashes a turned part along the figure, not along itself', () => {
    const rig = new Rig(DATA, raw());
    rig.pose[BODY].rot = 0.6;
    const body = { rot: 0.25, sx: 0.7, sy: 1.3 };
    const head = drawn(rig, body)[HEAD];
    head.updateLocalTransform();
    const m = head.localTransform;
    // want the body's turn, then its squash, then the part's own turn
    const [kx, ky] = [body.sx, body.sy];
    const [wc, ws] = [Math.cos(0.6), Math.sin(0.6)];
    const [c, s] = [Math.cos(body.rot), Math.sin(body.rot)];
    const col = (x: number, y: number) => [x * c - y * s, x * s + y * c];
    const [a, b] = col(kx * wc, ky * ws);
    const [cc, d] = col(-kx * ws, ky * wc);
    expect([m.a, m.b, m.c, m.d]).toEqual([a, b, cc, d].map((v) => expect.closeTo(v, 6)));
  });

  it('leaves no skew on a sprite the layer hands out next', () => {
    const rig = new Rig(DATA, raw());
    rig.pose[BODY].rot = 0.6;
    const layer = new SpriteLayer();
    layer.begin();
    rig.draw(layer, { ...STAND, sx: 0.5 });
    layer.begin();
    const s = layer.put(raw(), 0, 0, 10);
    expect([s.skew.x, s.skew.y]).toEqual([0, 0]);
  });

  describe('index and need', () => {
    it('gives back the part a clip poses, and -1 from index for one that is not there', () => {
      const rig = new Rig(DATA, raw());
      expect([rig.index('head'), rig.index('body')]).toEqual([HEAD, BODY]);
      expect(rig.index('tail')).toBe(-1);
      expect(rig.need('head')).toBe(HEAD);
    });

    it('says so rather than hand a clip part -1 for one it cannot do without', () => {
      const rig = new Rig(DATA, raw());
      expect(() => rig.need('tail')).toThrow(/tail/);
    });
  });

  it('says so rather than spin for ever on parts that hang off one another in a ring', () => {
    const ring: RigData = {
      ...DATA,
      parts: [
        { name: 'head', frame: [30, 0, 40, 60], pivot: [20, 60], at: [0, -140], parent: 'body' },
        { name: 'body', frame: [20, 60, 60, 140], pivot: [30, 140], at: [0, 0], parent: 'head' },
      ],
    };
    expect(() => new Rig(ring, raw())).toThrow(/ring/);
  });
});

describe('rigHas', () => {
  it('holds only for a cut that has every part the clip poses by name', () => {
    expect(rigHas(DATA, ['head', 'body'])).toBe(true);
    expect(rigHas(DATA, ['head'])).toBe(true);
    expect(rigHas(DATA, ['head', 'tail'])).toBe(false);
  });
});

describe('rigFits', () => {
  it('holds only for a cut that has the posed parts, at the index they are posed by', () => {
    expect(rigFits(DATA, { head: HEAD, body: BODY })).toBe(true);
    // the same parts the other way round, one part short, and one part too many
    expect(rigFits(DATA, { head: BODY, body: HEAD })).toBe(false);
    expect(rigFits(DATA, { head: HEAD })).toBe(false);
    expect(rigFits(DATA, { head: HEAD, body: BODY, tail: 2 })).toBe(false);
  });
});

describe('the rigs that ship', () => {
  const RIGS: [string, RigData][] = [
    ['grunt', GRUNT_RIG],
    ['runner', RUNNER_RIG],
    ['brute', BRUTE_RIG],
    ['flyer', FLYER_RIG],
    ['winder', WINDER_RIG],
    ['arcane bottle', ARCANE as RigData],
    ['fire bottle', FIRE as RigData],
    ['ice bottle', ICE as RigData],
    ['light bottle', LIGHT as RigData],
    ['lightning bottle', LIGHTNING as RigData],
    ['metal bottle', METAL as RigData],
    ['poison bottle', POISON as RigData],
    ['vine bottle', VINE as RigData],
    ['wind bottle', WIND as RigData],
  ];

  for (const [name, data] of RIGS) {
    describe(name, () => {
      /** The part's joint in the art's own pixels. */
      const joint = (p: RigData['parts'][number]) => [p.frame[0] + p.pivot[0], p.frame[1] + p.pivot[1]];

      it('hangs every part off a part that is there, one of them off the feet', () => {
        const names = data.parts.map((p) => p.name);
        expect(new Set(names).size).toBe(names.length);
        const roots = data.parts.filter((p) => p.parent === null);
        expect(roots).toHaveLength(1);
        for (const p of data.parts) if (p.parent) expect(names).toContain(p.parent);
      });

      it('rests each joint where its parent leaves it', () => {
        const by = new Map(data.parts.map((p) => [p.name, p]));
        for (const p of data.parts) {
          const base = p.parent ? joint(by.get(p.parent)!) : data.feet;
          const [jx, jy] = joint(p);
          expect([p.at[0], p.at[1]], p.name).toEqual([jx - base[0], jy - base[1]]);
        }
      });

      it('cuts every part out of the art, its joint inside its own cut', () => {
        for (const p of data.parts) {
          const [fx, fy, fw, fh] = p.frame;
          expect([fx >= 0, fy >= 0], p.name).toEqual([true, true]);
          expect([fx + fw <= data.size[0], fy + fh <= data.size[1]], p.name).toEqual([true, true]);
          expect([p.pivot[0] >= 0 && p.pivot[0] <= fw, p.pivot[1] >= 0 && p.pivot[1] <= fh], p.name).toEqual([true, true]);
        }
      });

      it('draws one sprite per part, out of the one texture', () => {
        const tex = new Texture({ source: new TextureSource({ width: data.size[0], height: data.size[1] }) });
        const parts = drawn(new Rig(data, tex), { h: data.size[1] });
        expect(parts).toHaveLength(data.parts.length);
        for (const s of parts) expect(s.texture.source).toBe(tex.source);
      });
    });
  }
});
