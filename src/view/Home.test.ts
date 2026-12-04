import { describe, expect, it, vi } from 'vitest';
import type { MetaSave } from '../sim/meta';
import type { HomeActions } from './Home';
import type { MenuFit } from './viewport';

const fit = { w: 720, h: 1280, wide: false } as MenuFit;

describe('Home (the lazy facade)', () => {
  it('shows the bare room until its chunk is in, and says so once', async () => {
    vi.resetModules();
    const home = await vi.importActual<typeof import('./Home')>('./Home');
    const bare = home.buildHome({} as MetaSave, {} as HomeActions, 'battle', null, '2026-12-04', fit);
    expect(bare.children).toHaveLength(1);
    expect(await home.loadHome()).toBe(true);
    expect(await home.loadHome()).toBe(false);
  });

  it('comes loaded to a test that imports it (testSetup.ts)', async () => {
    vi.resetModules();
    const home = await import('./Home');
    expect(await home.loadHome()).toBe(false);
  });
});
