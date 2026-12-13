// Vitest runs this ahead of every test file (vite.config.js). Two parts of the view are chunks the
// game loads before it needs them: the home screen's code (view/Home.ts), loaded before the home
// is shown, and the rig cuts past the first battle's (rig/later.ts), loaded before the art they
// cut. Every test that imports either, also after vi.resetModules(), gets it already in, as the
// game has it by then. So is the army of chapters 2-5 (sim/army), which the game loads before any
// battle that meets it, and its drawing (view/army); and the new potions (sim/kinds2), loaded before
// any battle that fields one.
import { vi } from 'vitest';
import '../sim/army';
import '../sim/kinds2';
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

// the chunks out of the main one that the boot fetches after the first frame (game/prefetch.ts):
// the result screen with its board, and the claim shows
vi.mock('../game/resultLoad', async (actual) => {
  const m = await actual<typeof import('../game/resultLoad')>();
  await m.resultCode.load();
  return m;
});

vi.mock('../game/rewardFlow', async (actual) => {
  const m = await actual<typeof import('../game/rewardFlow')>();
  await m.showCode.load();
  return m;
});
