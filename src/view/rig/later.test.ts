// The rig cuts that come after the first frame: none before they are fetched, every one after, and
// none the first battle needs among them.

import { describe, expect, it, vi } from 'vitest';
import { LINEUP } from '../../sim/types';
import { blankTexture } from '../potionKit';

const tex = () => blankTexture(200, 260);

describe('later rig cuts', () => {
  it('draws their looks whole until the cuts are in, and holds back none the first battle draws', async () => {
    vi.resetModules();
    const later = await vi.importActual<typeof import('./later')>('./later');
    vi.doMock('./later', () => later);
    const { rigFor } = await import('./rigs');
    const { bottleRig } = await import('./bottle');
    const runner = tex();
    expect(later.laterCut('runner')).toBeUndefined();
    expect(rigFor('runner', runner)).toBeUndefined();
    expect(bottleRig('poison', tex())).toBeUndefined();
    // the grunt and the starting lineup's bottles are in the main chunk
    expect(rigFor('grunt', tex())).toBeDefined();
    for (const kind of LINEUP) expect(bottleRig(kind, tex()), kind).toBeDefined();
    await later.loadLaterCuts();
    expect(later.laterCut('runner')?.parts.length).toBeGreaterThan(0);
    expect(rigFor('runner', runner)).toBeDefined();
    expect(bottleRig('poison', tex())).toBeDefined();
    vi.doUnmock('./later');
  });
});
