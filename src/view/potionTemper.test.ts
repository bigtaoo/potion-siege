// A potion figure carrying its temperament (temper.ts, mood.ts): the fire, light and arcane potions
// against one in the plain calm idle, all drawn by potion.ts.

import type { Graphics } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { INK, PotionLayer, stillPotion, type PotionLook, type PotionPose } from './potion';
import { blankTexture, countColor } from './potionKit';
import { CALM, temper } from './temper';

type Kind = 'fire' | 'light' | 'arcane' | 'wind' | 'calm';

const LID = 0xa1a1a1;

function look(kind: Kind): PotionLook {
  if (kind === 'calm') return { ...look('arcane'), temper: CALM };
  return { kind, body: blankTexture(204, 268), eyes: [[0.35, 0.5], [0.65, 0.5]], eyeSize: [0.05, 0.04], lid: LID, limb: 0xb2b2b2, mark: 'flame', glow: [0xc10000, 0x00c200, 0x0000c3], neck: [0.5, 0.1] };
}

/** Standing still, not blinking, long since its last throw and past its merge hop. */
function pose(over: Partial<PotionPose> = {}): PotionPose {
  return { x: 300, feet: 800, height: 100, alpha: 1, dim: false, phase: 0, time: 1, wind: 0, since: 5, pop: 5, ...over };
}

/** What it strokes over its eyes: lids, brows, a happy squint. */
function front(kind: Kind, over: Partial<PotionPose> = {}): Graphics {
  return stillPotion(look(kind), pose(over)).children[4] as Graphics;
}

describe('a potion with a temperament', () => {
  it('frowns as the fire potion winds up, where the calm one only reaches back', () => {
    const brows = countColor(front('fire', { wind: 0.5 }), 'stroke', INK) - countColor(front('calm', { wind: 0.5 }), 'stroke', INK);
    expect(brows).toBe(2);
  });

  it('frowns with foes at the wall, unless dimmed', () => {
    expect(countColor(front('fire', { fear: 1 }), 'stroke', INK)).toBeGreaterThan(countColor(front('fire'), 'stroke', INK));
    expect(countColor(front('fire', { fear: 1, dim: true }), 'stroke', INK)).toBe(countColor(front('fire', { dim: true }), 'stroke', INK));
    expect(countColor(front('calm', { fear: 1 }), 'stroke', INK)).toBe(countColor(front('calm'), 'stroke', INK));
  });

  it('shuts its eyes happily once the battle is won', () => {
    expect(countColor(front('fire', { won: true }), 'fill', LID)).toBe(2);
    expect(countColor(front('fire'), 'fill', LID)).toBe(0);
    expect(countColor(front('calm', { won: true }), 'fill', LID)).toBe(0);
  });

  it('bobs the fire potion off its feet, the calm one standing on them', () => {
    const ys = (kind: Kind) => new Set([1, 1.05, 1.1, 1.15, 1.2].map((time) => stillPotion(look(kind), pose({ time })).y));
    expect(ys('calm')).toEqual(new Set([800]));
    const fire = ys('fire');
    expect(fire.size).toBeGreaterThan(1);
    for (const y of fire) expect(y).toBeLessThanOrEqual(800);
  });

  it('winks one eye as the light potion puffs its chest, never when dimmed', () => {
    // 0.55 of the way through its first puff, its right eye shut
    const t = 0.55 * 1.3;
    expect(countColor(front('light', { time: t }), 'fill', LID)).toBe(1);
    expect(countColor(front('light', { time: t, dim: true }), 'fill', LID)).toBe(0);
  });

  it('floats the arcane potion off its feet', () => {
    for (const time of [0.3, 2, 3.7]) expect(stillPotion(look('arcane'), pose({ time })).y).toBeLessThan(800);
  });

  it('draws its face afresh every frame while its brow or lids move', () => {
    const redraws = (over: Partial<PotionPose>) => {
      const layer = new PotionLayer();
      layer.begin();
      layer.put(look('fire'), pose(over));
      const spy = vi.spyOn(layer.children[0].children[4] as Graphics, 'clear');
      for (let f = 1; f <= 3; f++) {
        layer.begin();
        layer.put(look('fire'), pose({ ...over, time: 1 + f / 30 }));
      }
      return spy.mock.calls.length;
    };
    expect(redraws({ fear: 1 })).toBe(3);
    expect(redraws({ won: true })).toBe(3);
    expect(redraws({})).toBe(0);
  });

  it("keeps the wind potion's mark upright while its twirl shows its back", () => {
    // half way through its first twirl, mirrored
    const p = stillPotion(look('wind'), pose({ time: 0.5 * temper('wind').fidget!.len }));
    const mark = p.children[3] as Graphics;
    expect(p.scale.x).toBeLessThan(0);
    expect(Math.abs(p.rotation)).toBeGreaterThan(0.01);
    // on the screen its up stays straight up
    p.updateLocalTransform();
    mark.updateLocalTransform();
    const world = p.localTransform.clone().append(mark.localTransform);
    const up = world.apply({ x: 0, y: -1 });
    const origin = world.apply({ x: 0, y: 0 });
    expect(up.x - origin.x).toBeCloseTo(0);
    expect(up.y).toBeLessThan(origin.y);
  });

  it('keeps lids to the eyes as drawn on a see-through one, whose eyes do not swell', () => {
    const fire = temper('fire');
    // shut in a blink, eyes wide with fright
    const lids = (alpha: number, wide: number) => {
      const l = { ...look('fire'), temper: { ...fire, fear: { ...fire.fear, wide } } };
      return (stillPotion(l, pose({ time: 0, alpha, fear: 1 })).children[4] as Graphics).bounds.width;
    };
    expect(lids(1, 0.3)).toBeGreaterThan(lids(1, 0));
    expect(lids(0.5, 0.3)).toBeCloseTo(lids(0.5, 0));
  });
});
