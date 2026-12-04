// The chapter looks let go of are freed once nothing can draw them, and the next endless band's
// are baked ahead in idle time.

import { Texture } from 'pixi.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A canvas whose 2D context hands back a grey picture. */
function fakeCanvas(): void {
  vi.stubGlobal('ImageData', class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} });
  vi.stubGlobal('document', {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        drawImage: () => {},
        getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4).fill(140), width: w, height: h }),
        putImageData: () => {},
      }),
    }),
  });
}

const base = () => new Texture({ source: Texture.WHITE.source });

async function fresh() {
  vi.resetModules();
  return import('./enemyLooks');
}

beforeEach(() => {
  vi.useFakeTimers();
  fakeCanvas();
  vi.stubGlobal('requestIdleCallback', undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('looks let go of', () => {
  it('are freed RETIRE_MS after the chapter changes, not before, and never the art itself or a grey look', async () => {
    const { enemyLook, RETIRE_MS } = await fresh();
    const t = base();
    const one = enemyLook(t, 36, 1);
    const eliteOne = enemyLook(t, 36, 1, true);
    const grey = enemyLook(t, 36, 0);
    const kill = vi.spyOn(one, 'destroy');
    const killElite = vi.spyOn(eliteOne, 'destroy');
    const killGrey = vi.spyOn(grey, 'destroy');
    const killBase = vi.spyOn(t, 'destroy');
    enemyLook(t, 36, 2);
    vi.advanceTimersByTime(RETIRE_MS - 1);
    expect(kill).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(kill).toHaveBeenCalledWith(true);
    expect(killElite).toHaveBeenCalledWith(true);
    expect(killGrey).not.toHaveBeenCalled();
    expect(killBase).not.toHaveBeenCalled();
  });

  it('frees the rigs cut from a look with it', async () => {
    const { enemyLook, RETIRE_MS } = await fresh();
    const rigs = await import('./rig/rigs');
    const forget = vi.spyOn(rigs, 'forgetRigs');
    const t = base();
    const one = enemyLook(t, 36, 1);
    enemyLook(t, 36, 3);
    vi.advanceTimersByTime(RETIRE_MS);
    expect(forget).toHaveBeenCalledWith(one);
  });
});

describe('bakeAhead', () => {
  it("bakes the next band's looks of what the current one drew, one per idle moment, and keeps them", async () => {
    const { bakeAhead, enemyLook, RETIRE_MS } = await fresh();
    const a = base();
    const b = base();
    enemyLook(a, 36, 1);
    enemyLook(b, 36, 1, true);
    bakeAhead(2);
    vi.advanceTimersByTime(200);
    // baked already: asking for them bakes nothing new
    const put = vi.fn();
    vi.stubGlobal('document', { createElement: () => { put(); return { getContext: () => null }; } });
    const two = enemyLook(a, 36, 2);
    const eliteTwo = enemyLook(b, 36, 2, true);
    expect(put).not.toHaveBeenCalled();
    expect(two).not.toBe(a);
    expect(eliteTwo).not.toBe(b);
    const kill = vi.spyOn(two, 'destroy');
    vi.advanceTimersByTime(RETIRE_MS);
    expect(kill).not.toHaveBeenCalled();
  });

  it('does nothing before a chapter has been drawn, or for the chapter on screen', async () => {
    const { bakeAhead, enemyLook } = await fresh();
    const idle = vi.fn();
    vi.stubGlobal('requestIdleCallback', idle);
    bakeAhead(2);
    enemyLook(base(), 36, 2);
    bakeAhead(2);
    expect(idle).not.toHaveBeenCalled();
    bakeAhead(3);
    expect(idle).toHaveBeenCalledTimes(1);
    bakeAhead(3);
    expect(idle).toHaveBeenCalledTimes(1);
  });
});
