import type { Sprite } from 'pixi.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { noCanvas } from './fakeArt';
import { stillPotion, type PotionLook, type PotionPose } from './potion';
import { crescentTexture } from './potionGlass';
import { blankTexture } from './potionKit';
import { CALM } from './temper';

const GLOW: [number, number, number] = [0xc10000, 0x00c200, 0x0000c3];

function look(over: Partial<PotionLook> = {}): PotionLook {
  return { kind: 'fire', temper: CALM, body: blankTexture(204, 268), eyes: [[0.35, 0.58], [0.65, 0.58]], eyeSize: [0.05, 0.04], lid: 0xa1a1a1, limb: 0xb2b2b2, mark: 'flame', glow: GLOW, neck: [0.5, 0.05], surface: { x: 0.5, y: 0.4, half: 0.2 }, ...over };
}

function pose(over: Partial<PotionPose> = {}): PotionPose {
  return { x: 300, feet: 800, height: 100, alpha: 1, dim: false, phase: 0, time: 1, wind: 0, since: 5, pop: 5, ...over };
}

/** The line on its liquid. */
function line(l: PotionLook, p: PotionPose): Sprite {
  return stillPotion(l, p).children[3] as Sprite;
}

describe('the line on a potion\'s liquid', () => {
  beforeAll(noCanvas);

  it('lies across the liquid where the art has it, as wide as the surface, in the lightest glow', () => {
    const s = line(look(), pose());
    expect(s.visible).toBe(true);
    expect(s.texture).toBe(crescentTexture());
    expect(s.tint).toBe(GLOW[2]);
    // a bottle 100 tall standing 10 above the feet: its surface 0.4 down from its top
    expect(s.y).toBeCloseTo(-10 - 60, -1);
    expect(s.x).toBeCloseTo(0, -1);
    expect(s.width).toBeCloseTo(0.4 * 204 * (100 / 268), 1);
  });

  it('is laid straight off the one picture when the bottle is not bent', () => {
    const s = line(look(), pose({ alpha: 0.6 }));
    expect(s.visible).toBe(true);
    expect(s.y).toBeCloseTo(-10 - 60, 0);
    expect(s.x).toBeCloseTo(0, 5);
  });

  it('rides the neck when the liquid fills it', () => {
    const s = line(look({ surface: { x: 0.5, y: 0.2, half: 0.3, on: 'neck' } }), pose());
    expect(s.visible).toBe(true);
    expect(s.y).toBeLessThan(-70);
  });

  it('keeps level as the bottle leans, and sloshes after a throw', () => {
    const tilted = stillPotion(look(), pose({ spin: 0.3 }));
    const s = tilted.children[3] as Sprite;
    expect(s.rotation + tilted.rotation).toBeCloseTo(tilted.rotation * 0.15, 1);
    const calm = line(look(), pose({ time: 1.25 }));
    const thrown = line(look(), pose({ time: 1.25, since: 0.05 }));
    expect(Math.abs(thrown.rotation)).toBeGreaterThan(Math.abs(calm.rotation));
  });

  it('is gone from a bottle with no liquid, and from one pouring itself out', () => {
    expect(line(look({ surface: undefined }), pose()).visible).toBe(false);
    expect(line(look(), pose({ tilt: 1.2 })).visible).toBe(false);
  });
});
