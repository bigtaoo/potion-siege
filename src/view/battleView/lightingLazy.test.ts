import { Container } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import * as lighting from './lighting';
import { LazyScenery, SCENERY_AFTER, SCENERY_FADE } from './lightingLazy';

/** A view holding the field's ground, the floor and the wall, and a scenery for it whose chunk
 *  is the module itself, handed over when `fetch` is asked for it. */
function scene() {
  const fetch = vi.fn(() => Promise.resolve(lighting));
  const lazy = new LazyScenery(fetch);
  const view = new Container();
  const [ground, floor, wall] = ['ground', 'floor', 'wall'].map((label) => view.addChild(new Container({ label })));
  lazy.mount(view, ground, floor, wall);
  return { lazy, fetch, view, wall };
}

describe('the scenery fetched once the first frames are up', () => {
  it('asks for nothing until the first frames are on screen, then once', async () => {
    const { lazy, fetch } = scene();
    for (let k = 1; k < SCENERY_AFTER; k++) lazy.update(1 / 30);
    expect(fetch).not.toHaveBeenCalled();
    lazy.update(1 / 30);
    lazy.update(1 / 30);
    await lazy.load();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('hands the scenery what it missed: its place, the room, the chapter and the level', async () => {
    const { lazy, view } = scene();
    lazy.reach(120, 40);
    lazy.chapter('bg_snow');
    lazy.level = () => 0;
    await lazy.load();
    const s = lazy.scenery!;
    expect(view.children.map((c) => c.label)).toEqual(['roadWear', 'ground', 'floor', 'workshop', 'workshopLit', 'ambient', 'wall', 'vignette']);
    expect(s.decals.bounds.width).toBeGreaterThan(0);
    lazy.update(0.1);
    expect(s.ambient.layer.visible).toBe(false);
    const clear = vi.spyOn(s.decals, 'clear');
    lazy.chapter('bg_rail');
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('fades its layers in, and the wall from plain into the chapter\'s light', async () => {
    const { lazy, wall } = scene();
    lazy.chapter('bg_clock');
    await lazy.load();
    const s = lazy.scenery!;
    expect([s.vignette.alpha, wall.tint]).toEqual([0, 0xffffff]);
    lazy.update(SCENERY_FADE / 2);
    expect(s.vignette.alpha).toBeCloseTo(0.5);
    expect(wall.tint).not.toBe(0xffffff);
    lazy.update(2);
    expect([s.vignette.alpha, s.decals.alpha, s.workshop.lit.alpha, wall.tint]).toEqual([1, 1, 1, lighting.WALL_LIGHT.bg_clock]);
  });

  it('plays on without it when its chunk does not come', async () => {
    const lazy = new LazyScenery(() => Promise.reject(new Error('offline')));
    lazy.chapter('bg_field');
    await lazy.load();
    expect(lazy.scenery).toBeNull();
    expect(() => lazy.update(0.1)).not.toThrow();
  });
});
