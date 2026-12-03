import { Container, type Sprite } from 'pixi.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { turnView } from '../landView';
import { DESIGN_W } from '../viewport';
import { Ambient, LOOKS, hash } from './ambient';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('../media', async (real) => ({ ...(await real<typeof import('../media')>()), reducedMotion: () => motion.reduced }));

const CLOUDS = 3;

function ambient(key: string, top = 0): Ambient {
  const a = new Ambient();
  a.reach(top);
  a.chapter(key);
  return a;
}

/** The layer's sprites: the clouds, the motes, then the puffs. */
function sprites(a: Ambient): Sprite[] {
  return a.layer.children as Sprite[];
}

function motes(a: Ambient, key: string): Sprite[] {
  return sprites(a).slice(CLOUDS, CLOUDS + LOOKS[key].count);
}

afterEach(() => {
  motion.reduced = false;
  turnView(new Container(), false);
});

describe('the ambient layer over a field', () => {
  it('numbers its sprites the same on every run, each between 0 and 1', () => {
    const ns = [0, 1, 2.5, 99, -7].map(hash);
    expect(ns).toEqual([0, 1, 2.5, 99, -7].map(hash));
    for (const n of ns) expect(n >= 0 && n < 1).toBe(true);
    expect(new Set(ns).size).toBe(ns.length);
  });

  it('shows every mote at the top level, half below it and nothing at the lowest', () => {
    const a = ambient('bg_snow');
    const count = LOOKS.bg_snow.count;
    a.update(0.1, 2);
    expect([a.layer.visible, motes(a, 'bg_snow').filter((s) => s.visible).length]).toEqual([true, count]);
    a.update(0.1, 1);
    expect(motes(a, 'bg_snow').filter((s) => s.visible).length).toBe(Math.ceil(count / 2));
    a.update(0.1, 0);
    expect(a.layer.visible).toBe(false);
  });

  it('is off for a player who asked for less motion, and on a field it has no look for', () => {
    const a = ambient('bg_snow');
    motion.reduced = true;
    a.update(0.1, 2);
    expect(a.layer.visible).toBe(false);
    motion.reduced = false;
    const none = ambient('bg_nowhere');
    none.update(0.1, 2);
    expect([none.layer.visible, none.layer.children.length]).toEqual([false, 0]);
  });

  it('drifts the same way on every run', () => {
    const [a, b] = [ambient('bg_field'), ambient('bg_field')];
    for (let k = 0; k < 20; k++) {
      a.update(1 / 30, 2);
      b.update(1 / 30, 2);
    }
    const at = (x: Ambient) => sprites(x).map((s) => [s.x, s.y, s.rotation, s.alpha]);
    expect(at(a)).toEqual(at(b));
  });

  it('keeps its motes on the field, coming round past its edges out of sight', () => {
    const a = ambient('bg_snow', 200);
    for (let t = 0; t < 60; t += 1.7) {
      a.update(1.7, 2);
      for (const s of motes(a, 'bg_snow')) {
        expect(s.x).toBeGreaterThanOrEqual(-40);
        expect(s.x).toBeLessThanOrEqual(DESIGN_W + 40);
        expect(s.y).toBeGreaterThanOrEqual(-240);
      }
    }
  });

  it('lets snow fall and sparks rise', () => {
    const fall = (key: string): number => {
      const a = ambient(key);
      a.update(0.01, 2);
      const s = motes(a, key)[0];
      const y = s.y;
      a.update(0.5, 2);
      return s.y - y;
    };
    expect(fall('bg_snow')).toBeGreaterThan(0);
    expect(fall('bg_foundry')).toBeLessThan(0);
  });

  it('puffs steam off the chapter\'s chimneys only, rising and fading', () => {
    const a = ambient('bg_foundry');
    const puffs = (): Sprite[] => sprites(a).slice(CLOUDS + LOOKS.bg_foundry.count);
    expect(puffs().filter((s) => s.visible).length).toBe(LOOKS.bg_foundry.chimneys.length * 5);
    a.update(0.2, 2);
    for (const s of puffs()) expect(s.alpha).toBeLessThanOrEqual(0.4);
    a.chapter('bg_snow');
    expect(sprites(a).filter((s) => s.visible).length).toBe(CLOUDS + LOOKS.bg_snow.count);
    a.chapter('bg_field');
    expect(sprites(a).filter((s) => s.visible).length).toBe(CLOUDS + LOOKS.bg_field.count + LOOKS.bg_field.chimneys.length * 5);
  });

  it('turns its clouds and motes with a field lying on its side', () => {
    turnView(new Container(), true);
    const a = ambient('bg_snow');
    a.update(0.1, 2);
    expect(sprites(a)[0].rotation).toBeCloseTo(-Math.PI / 2);
    expect(motes(a, 'bg_snow')[0].rotation).toBeCloseTo(-Math.PI / 2);
  });

  it('flickers its sparks and fireflies, and spins its leaves', () => {
    for (const key of ['bg_foundry', 'bg_clock', 'bg_field']) {
      const a = ambient(key);
      const seen = new Set<number>();
      for (let k = 0; k < 6; k++) {
        a.update(0.13, 2);
        const s = motes(a, key)[1];
        seen.add(key === 'bg_field' ? s.rotation : s.alpha);
      }
      expect(seen.size).toBeGreaterThan(3);
    }
  });
});
