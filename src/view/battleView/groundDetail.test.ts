import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { DESIGN_W } from '../viewport';
import { CanvasPen } from './decalPen';
import { GROUND_Y0, GROUND_Y1, groundTexture } from './groundBake';
import { groundDetail } from './groundDetail';

const KEYS = ['bg_field', 'bg_snow', 'bg_rail', 'bg_foundry', 'bg_clock', 'bg_unknown'];

describe('the ground\'s detail', () => {
  it('lies on the field between its two depths for every chapter', () => {
    for (const key of KEYS) {
      const g = new Graphics();
      groundDetail(g, key, 7, 300, 1200);
      const b = g.bounds;
      expect(b.width, key).toBeGreaterThan(DESIGN_W * 0.5);
      expect(b.minY, key).toBeGreaterThan(280);
      expect(b.maxY, key).toBeLessThan(1240);
    }
  });

  it('lays out the same from the same seed and otherwise from another', () => {
    const draw = (seed: number) => {
      const g = new Graphics();
      groundDetail(g, 'bg_field', seed, 300, 1200);
      return g.bounds.rectangle.toString();
    };
    expect(draw(3)).toBe(draw(3));
    expect(draw(3)).not.toBe(draw(4));
  });

  it('is not baked where there is no canvas', () => {
    expect(GROUND_Y1).toBeGreaterThan(GROUND_Y0);
    expect(groundTexture('bg_field')).toBeNull();
  });
});

describe('the pen onto a canvas', () => {
  it('moves every y down by its offset and ends the shapes at each fill and stroke', () => {
    const calls: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, k: string) => (...a: unknown[]) => calls.push(`${k}(${a.join(',')})`),
      set: (_, k: string, v) => (calls.push(`${k}=${v}`), true),
    }) as unknown as CanvasRenderingContext2D;
    const pen = new CanvasPen(ctx, -100);
    pen.moveTo(1, 110).lineTo(2, 120).arc(0, 100, 5, 0, 1).fill({ color: 0x102030, alpha: 0.5 });
    pen.circle(0, 100, 4).ellipse(0, 100, 4, 2).poly([0, 100, 1, 101, 2, 100]).stroke({ width: 3, color: 0xffffff });
    pen.moveTo(0, 0).stroke({ width: 2, color: 0, cap: 'round', join: 'bevel' });
    expect(calls.slice(0, 6)).toEqual(['beginPath()', 'moveTo(1,10)', 'lineTo(2,20)', 'arc(0,0,5,0,1)', 'fillStyle=rgba(16,32,48,0.5)', 'fill()']);
    expect(calls).toContain('ellipse(0,0,4,2,0,0,6.283185307179586)');
    expect(calls).toContain('lineTo(1,1)');
    expect(calls).toContain('strokeStyle=rgba(255,255,255,1)');
    expect(calls.slice(-6)).toEqual(['strokeStyle=rgba(0,0,0,1)', 'lineWidth=2', 'lineCap=round', 'lineJoin=bevel', 'stroke()', 'beginPath()']);
  });
});
