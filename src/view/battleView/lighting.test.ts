import { Container, Graphics } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { roadDecals } from './ambientDecals';
import { WALL_BOTTOM } from './wall';
import { Scenery, WALL_LIGHT, mix } from './lighting';
import { CORNER, vignetteTexture } from './lightingBake';

/** A view holding the field's ground, the floor under the wall's back and the wall, in order. */
function scene() {
  const s = new Scenery();
  const view = new Container();
  const [ground, floor, wall] = ['ground', 'floor', 'wall'].map((label) => view.addChild(new Container({ label })));
  s.mount(view, ground, floor, wall);
  return { s, view, labels: () => view.children.map((c) => c.label) };
}

describe('the scenery round a battle', () => {
  it('lays the wear under the ground, the workshop and the motes over the floor, the vignette over the wall', () => {
    const { labels } = scene();
    expect(labels()).toEqual(['roadWear', 'ground', 'floor', 'workshop', 'workshopLit', 'ambient', 'wall', 'vignette']);
  });

  it('wears a road for each chapter once, its own way', () => {
    const { s } = scene();
    s.chapter('bg_snow');
    const snow = s.decals.bounds.clone();
    expect(snow.width).toBeGreaterThan(0);
    const clear = vi.spyOn(s.decals, 'clear');
    s.chapter('bg_snow');
    expect(clear).not.toHaveBeenCalled();
    s.chapter('bg_rail');
    expect(clear).toHaveBeenCalledTimes(1);
    expect(s.decals.bounds).not.toEqual(snow);
  });

  it('follows the governor\'s level with the motes and the workshop', () => {
    const { s } = scene();
    s.chapter('bg_snow');
    s.update(0.1);
    expect(s.ambient.layer.visible).toBe(true);
    s.level = () => 0;
    s.update(0.1);
    expect(s.ambient.layer.visible).toBe(false);
  });

  it("lays the chapter's light on the wall and the floor, fading it in only with a fading field", () => {
    const { s, view } = scene();
    const lit = () => ['wall', 'ground', 'floor'].map((l) => view.getChildByLabel(l)!.tint);
    s.chapter('bg_snow');
    expect(lit()).toEqual([WALL_LIGHT.bg_snow, WALL_LIGHT.bg_snow, WALL_LIGHT.bg_snow]);
    s.chapter('bg_foundry');
    expect(lit()[0]).toBe(WALL_LIGHT.bg_foundry);
    s.chapter('bg_clock', 1.6);
    expect(lit()[0]).toBe(WALL_LIGHT.bg_foundry);
    s.update(0.8);
    expect(lit()[0]).toBe(mix(WALL_LIGHT.bg_foundry, WALL_LIGHT.bg_clock, 0.5));
    s.update(1);
    expect(lit()).toEqual([WALL_LIGHT.bg_clock, WALL_LIGHT.bg_clock, WALL_LIGHT.bg_clock]);
    s.chapter('bg_nowhere');
    expect(lit()[0]).toBe(0xffffff);
  });

  it('wears no road and lights nothing with no chapter yet', () => {
    const { s, view } = scene();
    s.chapter('bg_rail');
    s.chapter('');
    expect([s.decals.bounds.width, view.getChildByLabel('wall')!.tint]).toEqual([0, 0xffffff]);
  });

  it('mixes two colours channel by channel', () => {
    expect([mix(0x000000, 0xffffff, 0), mix(0x000000, 0xffffff, 1), mix(0x204060, 0x406080, 0.5)]).toEqual([0, 0xffffff, 0x305070]);
  });

  it('has no vignette where there is nothing to bake it on, and darkens the corners by a quarter', () => {
    const { s } = scene();
    s.reach(120, 80);
    expect(vignetteTexture()).toBeNull();
    expect(s.vignette.bounds.width).toBe(0);
    expect(CORNER).toBe(0.25);
  });
});

describe('the road\'s wear', () => {
  it("stays down the middle of the road, between the top and the wall's back", () => {
    for (const key of ['bg_field', 'bg_snow', 'bg_rail', 'bg_foundry', 'bg_clock']) {
      const g = new Graphics();
      roadDecals(g, key);
      const b = g.bounds;
      expect(b.left).toBeGreaterThan(540 - 260);
      expect(b.right).toBeLessThan(540 + 260);
      expect(b.top).toBeGreaterThan(200);
      expect(b.bottom).toBeLessThan(WALL_BOTTOM);
    }
  });

  it('lays out the same on every run', () => {
    const [a, b] = [new Graphics(), new Graphics()];
    roadDecals(a, 'bg_clock');
    roadDecals(b, 'bg_clock');
    expect(a.bounds).toEqual(b.bounds);
    expect((a.context as { instructions: unknown[] }).instructions.length).toBe((b.context as { instructions: unknown[] }).instructions.length);
  });
});
