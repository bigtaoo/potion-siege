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

  it('builds the screen again once the code comes in after a bare room, asking again while it fails', async () => {
    vi.resetModules();
    vi.useFakeTimers();
    let fail = true;
    vi.doMock('./homeBuild', async (actual) => {
      if (fail) throw new Error('offline');
      return actual();
    });
    try {
      const home = await vi.importActual<typeof import('./Home')>('./Home');
      const late = vi.fn();
      home.whenHomeLate(late);
      home.buildHome({} as MetaSave, {} as HomeActions, 'battle', null, '2026-12-04', fit);
      await vi.advanceTimersByTimeAsync(0);
      expect(late).not.toHaveBeenCalled();
      fail = false;
      await vi.advanceTimersByTimeAsync(home.HOME_RETRY_MS);
      await vi.waitFor(() => expect(late).toHaveBeenCalledTimes(1));
    } finally {
      vi.doUnmock('./homeBuild');
      vi.useRealTimers();
    }
  });

  it('comes loaded to a test that imports it (testSetup.ts)', async () => {
    vi.resetModules();
    const home = await import('./Home');
    expect(await home.loadHome()).toBe(false);
  });
});
