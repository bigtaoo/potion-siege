// What the steam tank shows over its rig: bolts on its wheels and seams on its tracks that run
// with the ground it covers, steam from its stacks, its eyes glowing, the blast of each shot.

import type { Sprite } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import type { Enemy } from '../../sim/types';
import { SpriteLayer } from '../art';
import { blankTexture } from '../potionKit';
import { type Body, Rig } from './rig';
import { TANK_RIG } from './tank';
import { BOLTS, EYES, PITCH, PUFFS, WHEELS, mul, puffAges, seamOffset, tankDress, wheelTurn } from './tankFx';

const GLOW = 0xff6a2a;
const FLASH = 0xffe08a;
const SEAM = 0x0d0a09;
const BOLT = 0x1d150f;

const BODY: Body = { x: 540, y: 900, h: 435, rot: 0, sx: 1, sy: 1 };

/** The tank, id 0 (its blow at phase `t` of its one-second beat), walking unless told otherwise. */
const tank = (over: Partial<Enemy> = {}) => ({ id: 0, kind: 'boss', x: 540, y: 300, radius: 40, atWall: false, freezeTime: 0, ...over }) as Enemy;

/** The sprites tankDress puts over the tank `e` at battle time `t`, drawn as `body` and moved
 *  `fwd` on from where it is. */
function dressed(e: Enemy, t: number, tint?: number, fwd?: number, body = BODY): Sprite[] {
  const rig = new Rig(TANK_RIG, blankTexture(516, 435));
  rig.rest();
  const layer = new SpriteLayer();
  layer.begin();
  rig.draw(layer, body);
  const parts = layer.children.length;
  tankDress(layer, rig, body, e, t, tint, fwd);
  layer.end();
  return (layer.children as Sprite[]).slice(parts);
}
const tinted = (sprites: Sprite[], tint: number) => sprites.filter((s) => s.tint === tint);

describe('mul', () => {
  it('leaves a colour be under white and darkens it channel by channel', () => {
    expect(mul(0x123456, 0xffffff)).toBe(0x123456);
    expect(mul(0xff8040, 0x808080)).toBe(0x804020);
    expect(mul(0xff8040, 0x000000)).toBe(0);
  });
});

describe('wheelTurn', () => {
  it('turns a wheel back once round for each length of its rim it runs', () => {
    expect(wheelTurn(0, 60)).toBeCloseTo(0, 9);
    expect(wheelTurn(2 * Math.PI * 60, 60)).toBeCloseTo(-2 * Math.PI, 9);
    expect(Math.abs(wheelTurn(100, 46))).toBeGreaterThan(Math.abs(wheelTurn(100, 60)));
  });
});

describe('seamOffset', () => {
  it('runs from 0 to a link along and comes round again, backing up as well', () => {
    expect(seamOffset(0)).toBe(0);
    expect(seamOffset(5)).toBe(5);
    expect(seamOffset(PITCH + 5)).toBe(5);
    expect(seamOffset(-3)).toBe(PITCH - 3);
  });
});

describe('puffAges', () => {
  it('keeps PUFFS puffs a chug apart, youngest first, each in its life', () => {
    for (const t of [0, 0.4, 1.7, 33]) {
      const ages = puffAges(t, 0);
      expect(ages).toHaveLength(PUFFS);
      for (const [j, k] of ages.entries()) {
        expect(k).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThan(1);
        if (j) expect(k - ages[j - 1]).toBeCloseTo(1 / PUFFS, 9);
      }
    }
  });

  it('lets a new puff out as the stack\'s cap is highest', () => {
    expect(puffAges(Math.PI / 12, Math.PI / 2)[0]).toBeCloseTo(0, 9);
    expect(puffAges(0, 0)[0]).toBeCloseTo(0, 9);
  });
});

describe('tankDress', () => {
  it('bolts every wheel and seams its tracks', () => {
    const s = dressed(tank(), 0.2);
    expect(tinted(s, BOLT)).toHaveLength(WHEELS.length * BOLTS);
    expect(tinted(s, SEAM).length).toBeGreaterThan(4);
    for (const seam of tinted(s, SEAM)) expect(seam.alpha).toBeLessThanOrEqual(0.75);
  });

  it('turns the bolts as the tank comes on', () => {
    const at = (y: number) => tinted(dressed(tank({ y }), 0.2), BOLT).map((b) => [b.x, b.y]);
    expect(at(300)).not.toEqual(at(310));
    expect(at(300)).toEqual(at(300));
  });

  it('turns the bolts with its body as drawn, lunging at the wall or knocked back by a hit', () => {
    const at = (y: number, fwd?: number) => tinted(dressed(tank({ y, atWall: true }), 0.2, undefined, fwd), BOLT).map((b) => [b.x, b.y]);
    expect(at(300, 10)).toEqual(at(310));
    expect(at(300, -4)).toEqual(at(296));
    expect(at(300, 0)).toEqual(at(300));
  });

  it('squashes its bolts and eyes with its body', () => {
    const squat: Body = { ...BODY, sx: 1.2, sy: 0.8 };
    const plain = dressed(tank(), 0.2);
    const squashed = dressed(tank(), 0.2, undefined, undefined, squat);
    for (const tint of [BOLT, GLOW]) {
      const [a, b] = [tinted(plain, tint)[0], tinted(squashed, tint)[0]];
      expect(b.width / a.width, tint.toString(16)).toBeCloseTo(1.2, 6);
      expect(b.height / a.height, tint.toString(16)).toBeCloseTo(0.8, 6);
    }
  });

  it('darkens its seams, glow and steam with the look on it as well', () => {
    const look = 0x808080;
    const s = dressed(tank(), 0.2, look);
    expect(tinted(s, mul(GLOW, look))).toHaveLength(EYES.length);
    expect(tinted(s, mul(SEAM, look)).length).toBeGreaterThan(4);
    expect(tinted(s, GLOW)).toHaveLength(0);
    // nothing over it brighter than the look lets through
    for (const p of s) for (const sh of [16, 8, 0]) expect((p.tint >> sh) & 255).toBeLessThanOrEqual(0x80);
    expect(tinted(dressed(tank({ atWall: true }), 0.7, look), mul(0xffe08a, look))).toHaveLength(1);
  });

  it('darkens the bolts with the look on the tank', () => {
    const s = dressed(tank(), 0.2, 0x808080);
    expect(tinted(s, mul(BOLT, 0x808080))).toHaveLength(WHEELS.length * BOLTS);
  });

  it('glows its eyes and lets out steam while it runs', () => {
    const s = dressed(tank(), 0.2);
    expect(tinted(s, GLOW)).toHaveLength(EYES.length);
    const steam = s.filter((p) => p.tint !== BOLT && p.tint !== GLOW && p.tint !== SEAM && p.width > 20);
    expect(steam.length).toBeGreaterThan(2);
  });

  it('shows nothing but its wheels and tracks stuck in ice', () => {
    const s = dressed(tank({ freezeTime: 30, atWall: true }), 0.7);
    expect(tinted(s, GLOW)).toHaveLength(0);
    expect(s.every((p) => p.tint === BOLT || p.tint === SEAM || p.width < 20)).toBe(true);
  });

  it('flashes at the muzzle as a shot lands on the wall, and only then', () => {
    expect(tinted(dressed(tank({ atWall: true }), 0.7), FLASH)).toHaveLength(1);
    expect(tinted(dressed(tank({ atWall: true }), 0.5), FLASH)).toHaveLength(0);
    expect(tinted(dressed(tank({ atWall: true }), 0.95), FLASH)).toHaveLength(0);
    expect(tinted(dressed(tank(), 0.7), FLASH)).toHaveLength(0);
  });
});
