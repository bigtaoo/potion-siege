// The save's schema (metaSchema.ts) sat on import cycles, through the challenge, the crystals and the
// rebrew. Vitest's module runner hands out a module on a cycle as it stands, half built, also to
// another import chain while the first is still loading it; meta.ts then built its default battle
// setup from a save version not yet set (resultScreen.test.ts, once on the CI runner).

import { expect, it, vi } from 'vitest';

it('gives meta.ts the whole save schema while another import is still loading it', async () => {
  let open = (): void => {};
  const gate = new Promise<void>((r) => (open = r));
  let inside = (): void => {};
  const stalled = new Promise<void>((r) => (inside = r));
  // the schema's own load stops at one of its last imports until the gate opens
  vi.doMock('./iapSave', async (orig) => {
    inside();
    await gate;
    return orig();
  });
  vi.resetModules();
  try {
    const schema = import('./metaSchema');
    await stalled;
    const meta = import('./meta');
    const early = await Promise.race([
      meta.then(() => 'loaded', (e: unknown) => String(e)),
      new Promise((r) => setTimeout(() => r('waiting'), 200)),
    ]);
    expect(early).toBe('waiting');
    open();
    const [s, m] = await Promise.all([schema, meta]);
    expect(m.BASE_SETUP.stage).toBe(1);
    expect(m.newMeta().v).toBe(s.SAVE_VERSION);
  } finally {
    open();
    vi.doUnmock('./iapSave');
    vi.resetModules();
  }
});
