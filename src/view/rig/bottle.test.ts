// The bottle's bend: which kinds have one, how the neck lags the bulb, and that the mark still
// rises out of the neck once the neck has moved.

import type { Texture } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { HERO_KINDS } from '../../sim/types';
import { SpriteLayer } from '../art';
import type { PotionLook } from '../potion';
import { blankTexture } from '../potionKit';
import { neckAt } from '../potionMarks';
import { type Bend, bendBottle, bottleRig, markOn } from './bottle';
import type { Rig } from './rig';

/** The fire bottle's art size (potionFire.json). */
const ART: [number, number] = [204, 268];
const NECK: [number, number] = [0.505, 0.05];
/** One full sway, the beat the bend keeps (bottle.ts SWAY). */
const SWAY_TURN = (2 * Math.PI) / 1.7;
/** One full breath (bottle.ts BREATH). */
const BREATH_TURN = (2 * Math.PI) / 3.2;

const tex = (): Texture => blankTexture(...ART);

function fireRig(): Rig {
  const rig = bottleRig('fire', tex());
  if (!rig) throw new Error('the fire bottle has no rig');
  return rig;
}

/** The neck and lip after one frame of the bend, from rest. */
function bend(over: Partial<Bend> = {}): { neck: { rot: number; x: number; y: number }; lip: { rot: number }; bulb: { rot: number; x: number; y: number } } {
  const rig = fireRig();
  rig.rest();
  bendBottle(rig, { t: 0, w: 0, r: 0, ...over });
  return { neck: { ...rig.pose[rig.index('neck')] }, lip: { ...rig.pose[rig.index('lip')] }, bulb: { ...rig.pose[rig.index('bulb')] } };
}

/** A fire potion's look, as art.ts builds it. */
function look(): PotionLook {
  return { kind: 'fire', body: blankTexture(...ART), eyes: [[0.35, 0.5]], eyeSize: [0.05, 0.04], lid: 0xa1a1a1, limb: 0xb2b2b2, mark: 'flame', glow: [0xc10000, 0x00c200, 0x0000c3], neck: NECK };
}

/** Where the mark stands on a bottle `bh` tall, after posing the rig with `b`. */
function mark(bh: number, b: Partial<Bend> = {}): [number, number] {
  const rig = fireRig();
  rig.rest();
  bendBottle(rig, { t: 0, w: 0, r: 0, ...b });
  const layer = new SpriteLayer();
  layer.begin();
  rig.draw(layer, { x: 0, y: -bh * 0.1, h: bh, rot: 0, sx: 1, sy: 1 });
  layer.end();
  return markOn(rig, NECK, bh, bh * 0.1);
}

describe('bottleRig', () => {
  it('cuts the fire bottle into a bulb, a neck and a lip, with its eyes and mouth copied over it', () => {
    const rig = fireRig();
    expect(rig.index('bulb')).toBeGreaterThanOrEqual(0);
    expect(rig.index('neck')).toBeGreaterThanOrEqual(0);
    expect(rig.index('lip')).toBeGreaterThanOrEqual(0);
    for (const part of ['eyeL', 'eyeR', 'mouth']) expect(rig.room(rig.index(part)).every((v) => v > 0)).toBe(true);
    expect(rig.pose).toHaveLength(6);
    expect([rig.width, rig.height]).toEqual(ART);
  });

  it('cuts every kind of bottle into the three parts the bend poses', () => {
    // comet's and charm's bottles wait for the owner's nod (ref/design/s18-units-batch2.md)
    for (const kind of HERO_KINDS.filter((k) => k !== 'comet' && k !== 'charm')) {
      const rig = bottleRig(kind, tex());
      expect(rig, kind).toBeDefined();
      for (const name of ['bulb', 'neck', 'lip']) expect(rig?.index(name), `${kind} ${name}`).toBeGreaterThanOrEqual(0);
    }
  });

  it('bends a bottle with no neck to speak of less far than a long-necked one', () => {
    const turn = (kind: (typeof HERO_KINDS)[number]): number => {
      const rig = bottleRig(kind, tex());
      if (!rig) throw new Error(`${kind} has no rig`);
      rig.rest();
      bendBottle(rig, { t: 0, w: 1, r: 0 });
      return Math.abs(rig.pose[rig.need('neck')].rot);
    };
    expect(turn('lightning')).toBeLessThan(turn('fire') * 0.8);
    expect(turn('arcane')).toBeLessThan(turn('fire'));
    expect(turn('lightning')).toBeGreaterThan(0);
  });

  it('cuts one rig per texture and keeps it', () => {
    const a = tex();
    const b = tex();
    expect(bottleRig('fire', a)).toBe(bottleRig('fire', a));
    expect(bottleRig('fire', a)).not.toBe(bottleRig('fire', b));
  });
});

describe('bendBottle', () => {
  it('bends the neck and the lip, never the bulb the figure stands on', () => {
    for (const b of [{}, { t: 0.4 }, { w: 1 }, { r: 0.6 }]) {
      expect(bend(b).bulb).toEqual({ rot: 0, x: 0, y: 0 });
    }
  });

  it('keeps the beat of the sway: the lean comes round again with the body', () => {
    const now = bend({ t: 0.37 });
    const later = bend({ t: 0.37 + SWAY_TURN });
    expect(later.neck.rot).toBeCloseTo(now.neck.rot, 6);
    expect(later.lip.rot).toBeCloseTo(now.lip.rot, 6);
  });

  it('lags the body: at rest the neck is still leaning where the body was', () => {
    // over a whole sway the neck leans both ways, and never sits still
    const turns = Array.from({ length: 24 }, (_, i) => bend({ t: (i * SWAY_TURN) / 24 }).neck.rot);
    expect(Math.min(...turns)).toBeLessThan(-0.02);
    expect(Math.max(...turns)).toBeGreaterThan(0.02);
  });

  it('breathes the neck up and down with the body, not with the sway', () => {
    expect(bend({ t: 0 }).neck.y).toBeCloseTo(0, 6);
    expect(bend({ t: BREATH_TURN / 4 }).neck.y).toBeCloseTo(-1.4, 6);
    expect(bend({ t: (3 * BREATH_TURN) / 4 }).neck.y).toBeCloseTo(1.4, 6);
    expect(bend({ t: BREATH_TURN }).neck.y).toBeCloseTo(0, 6);
  });

  it('hangs the neck forward as the throw is drawn back', () => {
    const rest = bend({ t: 0.5 });
    const drawn = bend({ t: 0.5, w: 1 });
    expect(drawn.neck.rot - rest.neck.rot).toBeCloseTo(0.16, 6);
    expect(drawn.lip.rot - rest.lip.rot).toBeCloseTo(0.096, 6);
  });

  it('drags the neck the other way through the throw, then overshoots once', () => {
    const rest = bend({ t: 0.5 }).neck.rot;
    // r runs 1 (just thrown) down to 0 (settled)
    expect(bend({ t: 0.5, r: 1 }).neck.rot - rest).toBeCloseTo(-0.28, 6);
    expect(bend({ t: 0.5, r: 0.19 }).neck.rot - rest).toBeGreaterThan(0.01);
    expect(bend({ t: 0.5, r: 0 }).neck.rot - rest).toBe(0);
  });

  it('whips the lip less than the neck, the same way', () => {
    for (const b of [{ w: 1 }, { r: 1 }, { r: 0.3 }]) {
      const rest = bend({ t: 0.5 });
      const now = bend({ t: 0.5, ...b });
      const neck = now.neck.rot - rest.neck.rot;
      const lip = now.lip.rot - rest.lip.rot;
      expect(lip / neck).toBeCloseTo(0.6, 6);
    }
  });
});

describe('markOn', () => {
  it('stands the mark where the one whole picture stood, while the bottle is straight', () => {
    // bendBottle's lean at t = 0 is a hair off rest, so this is the rested rig
    const rig = fireRig();
    rig.rest();
    const layer = new SpriteLayer();
    layer.begin();
    rig.draw(layer, { x: 0, y: -13.4, h: 134, rot: 0, sx: 1, sy: 1 });
    layer.end();
    const [x, y] = markOn(rig, NECK, 134, 13.4);
    const [fx, fy] = neckAt(look(), 134);
    expect(x).toBeCloseTo(fx, 6);
    expect(y).toBeCloseTo(fy, 6);
  });

  it('rides the neck once the neck has bent', () => {
    const [x0] = mark(134);
    const [x1] = mark(134, { w: 1 });
    const [x2] = mark(134, { r: 1 });
    expect(x1 - x0).toBeGreaterThan(1);
    expect(x2 - x0).toBeLessThan(-1);
  });

  it('scales with the bottle', () => {
    const small = mark(67, { w: 1 });
    const big = mark(134, { w: 1 });
    expect(big[0]).toBeCloseTo(small[0] * 2, 6);
    expect(big[1]).toBeCloseTo(small[1] * 2, 6);
  });
});
