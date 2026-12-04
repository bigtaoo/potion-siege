import { describe, expect, it } from 'vitest';
import type { Graphics } from 'pixi.js';
import { KillFx, MILESTONES, STREAK_GAP, STREAK_SHOWN } from './killFx';

describe('the kills as drawn', () => {
  it('counts a streak while kills come close together and starts again after a gap', () => {
    const fx = new KillFx();
    const reached: number[] = [];
    for (let i = 0; i < MILESTONES[1]; i++) {
      reached.push(fx.kill(500, 400, 1));
      fx.update(STREAK_GAP / 2);
    }
    expect(reached.filter(Boolean)).toEqual(MILESTONES.slice(0, 2));
    fx.update(STREAK_GAP * 3);
    for (let i = 1; i < MILESTONES[0]; i++) expect(fx.kill(500, 400, 1)).toBe(0);
    expect(MILESTONES[0]).toBeGreaterThan(STREAK_SHOWN);
  });

  it('lands each coin on the counter once, none for a kill worth nothing', () => {
    const fx = new KillFx();
    let landed = 0;
    fx.landed = () => landed++;
    fx.kill(300, 500, 2);
    fx.kill(700, 600, 0);
    fx.kill(800, 300, 1);
    for (let i = 0; i < 60; i++) fx.update(1 / 30);
    expect(landed).toBe(2);
    fx.clear();
    fx.kill(300, 500, 1);
    fx.clear();
    fx.update(5);
    expect(landed).toBe(2);
  });

  it('flies each coin in an arc to wherever the HUD says its counter is', () => {
    const fx = new KillFx();
    const to = { x: 900, y: 100 };
    fx.target = () => to;
    fx.kill(300, 1500, 1);
    const at = () => {
      const b = (fx['g'] as Graphics).bounds;
      return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
    };
    // halfway through its flight it is well off the straight line from the wreck to the counter
    for (let i = 0; i < 32; i++) fx.update(1 / 60);
    const mid = at();
    const off = Math.abs((mid.x - 300) * (to.y - 1500) - (mid.y - 1500) * (to.x - 300)) / Math.hypot(to.x - 300, to.y - 1500);
    expect(off).toBeGreaterThan(60);
    for (let i = 0; i < 14; i++) fx.update(1 / 60);
    const end = at();
    // a frame short of landing it is nearly there
    expect(Math.hypot(end.x - to.x, end.y - to.y)).toBeLessThan(120);
  });

  it('leaves its coins drawing alone while none flies', () => {
    const fx = new KillFx();
    const g = fx['g'] as Graphics;
    let clears = 0;
    const clear = g.clear.bind(g);
    g.clear = () => (clears++, clear());
    fx.update(1 / 30);
    expect(clears).toBe(0);
    fx.kill(300, 500, 1);
    for (let i = 0; i < 30; i++) fx.update(1 / 30);
    const flown = clears;
    expect(g.context.instructions.length).toBe(0);
    for (let i = 0; i < 10; i++) fx.update(1 / 30);
    expect(clears).toBe(flown);
  });
});
