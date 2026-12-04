// Vitest runs this ahead of every test file (vite.config.js). The home screen's code is a chunk the
// game loads before it shows the home (view/Home.ts); every test that imports it, also after
// vi.resetModules(), gets it with that chunk already in, as the game has it by then.
import { vi } from 'vitest';

vi.mock('./Home', async (actual) => {
  const home = await actual<typeof import('./Home')>();
  await home.loadHome();
  return home;
});
