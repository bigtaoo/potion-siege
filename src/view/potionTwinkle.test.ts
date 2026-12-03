import { Sprite, Texture } from 'pixi.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { noCanvas } from './fakeArt';
import { PotionLayer, stillPotion, type PotionLook, type PotionPose } from './potion';
import { blankTexture } from './potionKit';
import { layTwinkle, SHINE, TWINKLE, TWINKLE_TINT, twinkleAt, twinkleTexture, ultTwinkle } from './potionTwinkle';
import type { Rig } from './rig/rig';
import { CALM } from './temper';

/** Halfway through a twinkle, when it is open all the way, for a figure on beat 0. */
const PEAK = TWINKLE.life / 2;

function look(over: Partial<PotionLook> = {}): PotionLook {
  return { kind: 'fire', temper: CALM, body: blankTexture(204, 268), eyes: [[0.35, 0.58], [0.65, 0.58]], eyeSize: [0.05, 0.04], lid: 0xa1a1a1, limb: 0xb2b2b2, mark: 'flame', glow: [0xc10000, 0x00c200, 0x0000c3], neck: [0.5, 0.05], ...over };
}

function pose(over: Partial<PotionPose> = {}): PotionPose {
  return { x: 300, feet: 800, height: 100, alpha: 1, dim: false, phase: 0, time: PEAK, wind: 0, since: 5, pop: 5, ...over };
}

/** The twinkle on a potion in the battle: its last child. */
function twinkle(l: PotionLook, p: PotionPose): Sprite {
  const layer = new PotionLayer();
  layer.begin();
  layer.put(l, p);
  layer.end();
  const f = layer.children[0];
  return f.children[f.children.length - 1] as Sprite;
}

describe('the twinkle on a potion\'s glass', () => {
  beforeAll(noCanvas);

  it('opens and closes once a beat, each figure on its own', () => {
    expect(twinkleAt(0, 0)).toBe(0);
    expect(twinkleAt(PEAK, 0)).toBeCloseTo(1);
    expect(twinkleAt(TWINKLE.life, 0)).toBeCloseTo(0);
    expect(twinkleAt(TWINKLE.life + 0.1, 0)).toBe(0);
    expect(twinkleAt(PEAK + TWINKLE.every, 0)).toBeCloseTo(1);
    // before the start too, and a figure off the beat is shut while the first is open
    expect(twinkleAt(PEAK - TWINKLE.every, 0)).toBeCloseTo(1);
    expect(twinkleAt(PEAK, 1)).toBe(0);
  });

  it('opens on the window of light of a bottle, warm white, turning a little as it opens', () => {
    const s = twinkle(look(), pose());
    expect(s.visible).toBe(true);
    expect([s.tint, s.alpha, s.rotation]).toEqual([TWINKLE_TINT, TWINKLE.alpha, 0]);
    expect(s.height).toBeCloseTo(100 * TWINKLE.size);
    // upper left of the bottle's middle, over its body
    expect(s.x).toBeLessThan(0);
    expect(s.y).toBeLessThan(0);
    const half = twinkle(look(), pose({ time: TWINKLE.life / 6 }));
    expect(half.height).toBeCloseTo(100 * TWINKLE.size * 0.5);
    expect(half.rotation).toBeCloseTo(0.25);
  });

  it('is shut between twinkles, and on a dimmed, see-through or pouring bottle', () => {
    expect(twinkle(look(), pose({ time: 2 })).visible).toBe(false);
    expect(twinkle(look(), pose({ dim: true })).visible).toBe(false);
    expect(twinkle(look(), pose({ alpha: 0.6 })).visible).toBe(false);
    expect(twinkle(look(), pose({ tilt: 1.2 })).visible).toBe(false);
  });

  it('is never open on a still potion, which a page draws once and leaves', () => {
    const f = stillPotion(look(), pose());
    expect(f.children[f.children.length - 1].visible).toBe(false);
  });

  it('is carried by the bulb of a bottle that bends', () => {
    const carry = vi.fn((_i: number, ax: number, ay: number, out: { x: number; y: number }) => {
      out.x = ax - 100;
      out.y = ay - 200;
    });
    const rig = { width: 200, height: 200, need: () => 4, carry } as unknown as Rig;
    const s = new Sprite();
    layTwinkle(s, SHINE.fire, rig, rig, 100, 10, PEAK, 0);
    expect(carry).toHaveBeenCalledWith(4, SHINE.fire.x * 200, SHINE.fire.y * 200, expect.anything());
    expect(s.x).toBeCloseTo((SHINE.fire.x * 200 - 100) / 2);
    expect(s.y).toBeCloseTo((SHINE.fire.y * 200 - 200) / 2 - 10);
  });

  it('turns and scales with an ultimate, and fades with it', () => {
    const hero = new Sprite(blankTexture(100, 200));
    hero.position.set(50, 400);
    hero.scale.set(0.5);
    hero.rotation = Math.PI / 2;
    hero.alpha = 0.5;
    const s = new Sprite();
    expect(ultTwinkle(s, hero, { x: 0.5, y: 0.5 }, 2, 0)).toBe(false);
    expect(ultTwinkle(s, hero, { x: 0.5, y: 0.5 }, PEAK, 0)).toBe(true);
    // half its height up its middle, turned a quarter: off to its right
    expect(s.x).toBeCloseTo(50 + 50);
    expect(s.y).toBeCloseTo(400);
    expect(s.height).toBeCloseTo(100 * TWINKLE.size * 0.6);
    expect(s.alpha).toBeCloseTo(TWINKLE.alpha * 0.5);
  });
});

describe('the twinkle\'s star', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is a plain square with no page to draw on', () => {
    expect(twinkleTexture()).toBe(Texture.WHITE);
  });

  it('is baked once, four curved points and a round heart', async () => {
    const calls: string[] = [];
    const ctx = {
      fillStyle: '',
      beginPath: () => calls.push('path'),
      moveTo: () => calls.push('move'),
      quadraticCurveTo: () => calls.push('curve'),
      arc: () => calls.push('arc'),
      fill: () => calls.push('fill'),
    };
    const canvas = { width: 0, height: 0, getContext: () => ctx };
    const make = vi.fn(() => canvas);
    vi.stubGlobal('document', { createElement: make });
    const baked = new Texture({ source: Texture.WHITE.source });
    const from = vi.spyOn(Texture, 'from').mockReturnValue(baked);
    vi.resetModules();
    const { twinkleTexture: bake } = await import('./potionTwinkle');
    expect(bake()).toBe(baked);
    expect(bake()).toBe(baked);
    expect(make).toHaveBeenCalledOnce();
    expect(from).toHaveBeenCalledWith(canvas);
    expect([canvas.width, ctx.fillStyle]).toEqual([64, '#fff']);
    expect(calls).toEqual(['path', 'move', 'curve', 'curve', 'curve', 'curve', 'fill', 'path', 'arc', 'fill']);
  });

  it('stands in as a plain square where there is no drawing on the page', async () => {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
    vi.resetModules();
    const { twinkleTexture: bake } = await import('./potionTwinkle');
    expect(bake()).toBe(Texture.WHITE);
  });
});
