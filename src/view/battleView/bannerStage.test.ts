import { describe, expect, it } from 'vitest';
import type { Enemy } from '../../sim/types';
import { P } from '../kit/palette';
import { ALARM, BOSS_BAR, BannerStage, WAVE_PLATE, backOut } from './bannerStage';

const colors = (s: BannerStage) => (s.children[0] as import('pixi.js').Graphics).context.instructions.map((i) => (i.data as { style: { color: number } }).style.color);
const none = { boss: null, trail: 0 };
const boss = (hp: number) => ({ id: 1, kind: 'gear', hp, maxHp: 1000, x: 0, y: 0 }) as unknown as Enemy;

describe('the plates behind the wave banner', () => {
  it('put a brass-rimmed plate up for a wave, for as long as the banner, then draw nothing', () => {
    const s = new BannerStage();
    s.update(0.1, none);
    expect(s.showing).toBe(false);
    s.react([{ type: 'wave', wave: 2, boss: false }]);
    s.update(0.05, none);
    expect(colors(s)).toContain(P.brass);
    expect(colors(s)).not.toContain(P.red);
    expect(s.getLocalBounds().y).toBeCloseTo(WAVE_PLATE.y - WAVE_PLATE.h / 2 - 5, -1);
    s.update(WAVE_PLATE.time, none);
    expect(s.showing).toBe(false);
  });

  it('flash the edges red and put up the red plate lower down for the boss', () => {
    const s = new BannerStage();
    s.react([{ type: 'wave', wave: 10, boss: true }]);
    s.update(ALARM.time / ALARM.flashes / 2, none);
    expect(colors(s)).toContain(P.red);
    expect(s.getLocalBounds().y).toBeLessThan(1);
    // the alarm over, the plate still up
    s.update(ALARM.time - ALARM.time / ALARM.flashes / 2 + 0.01, none);
    expect(s.showing).toBe(true);
    expect(s.getLocalBounds().y).toBeGreaterThan(WAVE_PLATE.bossY - WAVE_PLATE.h);
  });

  it('take the plate down while the battle is paused', () => {
    const s = new BannerStage();
    s.react([{ type: 'wave', wave: 2, boss: false }]);
    s.update(0.1, none, true);
    expect(s.showing).toBe(false);
  });
});

describe('the boss bar', () => {
  it('hangs at the top of the screen while a boss is up, red to its hit points, cream to its trail, then fades', () => {
    const s = new BannerStage();
    s.update(1, { boss: boss(400), trail: 700 });
    const b = s.getLocalBounds();
    expect(b.y).toBeLessThan(BOSS_BAR.y - BOSS_BAR.h);
    expect(b.y + b.height).toBeGreaterThan(BOSS_BAR.y + BOSS_BAR.h / 2);
    expect(colors(s)).toEqual(expect.arrayContaining([P.red, P.brass, P.line]));
    s.update(0.2, none);
    expect(s.showing).toBe(true);
    s.update(0.3, none);
    expect(s.showing).toBe(false);
    s.update(1, { boss: boss(400), trail: 0 });
    s.clear();
    expect(s.showing).toBe(false);
  });

  it('is drawn afresh only when its boss is hit or something else shows', () => {
    const s = new BannerStage();
    const g = s.children[0] as import('pixi.js').Graphics;
    const e = boss(400);
    s.update(1, { boss: e, trail: 400 });
    const drawn = g.context.instructions.length;
    let clears = 0;
    const clear = g.clear.bind(g);
    g.clear = () => (clears++, clear());
    s.update(0.1, { boss: e, trail: 400 });
    s.update(0.1, { boss: e, trail: 400 });
    expect(clears).toBe(0);
    expect(g.context.instructions.length).toBe(drawn);
    e.hp = 300;
    s.update(0.1, { boss: e, trail: 400 });
    expect(clears).toBe(1);
    s.react([{ type: 'wave', wave: 2, boss: false }]);
    s.update(0.1, { boss: e, trail: 300 });
    s.update(0.1, { boss: e, trail: 300 });
    expect(clears).toBe(3);
  });

  it('opens with an ease past its size and back', () => {
    expect(backOut(0)).toBeCloseTo(0);
    expect(backOut(0.7)).toBeGreaterThan(1);
    expect(backOut(1)).toBeCloseTo(1);
  });
});
