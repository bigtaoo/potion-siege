import { Container } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import * as lighting from './lighting';
import { LazyScenery, SCENERY_FADE, SCENERY_LATE, SCENERY_TRIES } from './lightingLazy';

/** A view holding the field's ground, the floor and the wall, and a scenery for it whose chunk
 *  is the module itself, handed over when `fetch` is asked for it; `soon` holds what it
 *  scheduled for after the first frame. */
function scene(fetch = vi.fn(() => Promise.resolve(lighting)), mount = true) {
  const soon = vi.fn<(go: () => void) => void>();
  const lazy = new LazyScenery(fetch, soon);
  const view = new Container();
  const [ground, floor, wall] = ['ground', 'floor', 'wall'].map((label) => view.addChild(new Container({ label })));
  if (mount) lazy.mount(view, ground, floor, wall);
  return { lazy, fetch, soon, view, wall };
}

const settle = async () => {
  for (let i = 0; i < 4; i++) await Promise.resolve();
};

describe('the scenery fetched once the first frame is up', () => {
  it('is asked for once the first frame is up, once, and not again by the frames after', async () => {
    const { lazy, fetch, soon } = scene();
    expect(soon).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
    soon.mock.calls[0][0]();
    await lazy.load();
    for (let k = 0; k < SCENERY_LATE + 1; k++) lazy.update(1 / 30);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('is fetched by the frames anyway where nothing scheduled it', () => {
    const { lazy, fetch } = scene();
    for (let k = 1; k < SCENERY_LATE; k++) lazy.update(1 / 30);
    expect(fetch).not.toHaveBeenCalled();
    lazy.update(1 / 30);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('is never fetched for a field laid out without its art, where it has nowhere to go', () => {
    const { lazy, fetch, soon } = scene(undefined, false);
    for (let k = 0; k < SCENERY_LATE * 2; k++) lazy.update(1 / 30);
    expect([fetch.mock.calls.length, soon.mock.calls.length]).toEqual([0, 0]);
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

  it("fades its layers in, and the wall from plain into the chapter's light", async () => {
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

  it('plays on without it when its chunk does not come, and tries again a while on, a few times', async () => {
    const fetch = vi.fn(() => Promise.reject(new Error('offline')));
    const { lazy } = scene(fetch as never);
    lazy.chapter('bg_field');
    await lazy.load();
    await settle();
    expect(lazy.scenery).toBeNull();
    expect(() => lazy.update(0.1)).not.toThrow();
    for (let t = 0; t < SCENERY_TRIES + 2; t++) {
      for (let k = 0; k < SCENERY_LATE; k++) lazy.update(1 / 30);
      await settle();
    }
    expect(fetch).toHaveBeenCalledTimes(SCENERY_TRIES);
  });

  it('comes in on a later try', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(lighting);
    const { lazy } = scene(fetch);
    await lazy.load();
    await settle();
    for (let k = 0; k < SCENERY_LATE; k++) lazy.update(1 / 30);
    await settle();
    expect(lazy.scenery).not.toBeNull();
  });
});
