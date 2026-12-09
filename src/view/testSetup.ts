// Vitest runs this ahead of every test file (vite.config.js). Two parts of the view are chunks the
// game loads before it needs them: the home screen's code (view/Home.ts), loaded before the home
// is shown, and the rig cuts past the first battle's (rig/later.ts), loaded before the art they
// cut. Every test that imports either, also after vi.resetModules(), gets it already in, as the
// game has it by then. So is the army of chapters 2-5 (sim/army), which the game loads before any
// battle that meets it, and its drawing (view/army).
import { vi } from 'vitest';
import '../sim/army';
import './army';

vi.mock('./Home', async (actual) => {
  const home = await actual<typeof import('./Home')>();
  await home.loadHome();
  return home;
});

vi.mock('./rig/later', async (actual) => {
  const later = await actual<typeof import('./rig/later')>();
  await later.loadLaterCuts();
  return later;
});
