import { defineConfig, loadEnv } from 'vite';
import { bundleBudget } from './scripts/bundleBudget.mjs';
import { keepMaps } from './scripts/sourceMaps.mjs';
import { CHUNK_WARN_KB, preloadPixi } from './scripts/pixiPreload.mjs';
import { buildDefine, buildId, defaultSource } from './scripts/buildId.mjs';
import { WATCH_IGNORED } from './scripts/devWatch.mjs';
import { openBeacon } from './scripts/openBeacon.mjs';
import { configDefaults } from 'vitest/config';

/** Test files CI runs in a job of their own (ci.yml `deploy-script`), left out of `npm run test` when
 *  PS_TESTS_APART is set: the deploy script's test starts real shells, which a loaded machine starves. */
const TESTS_APART = ['server/test/deployScript.test.ts'];

/** A build gets the anonymous `open_*` load checkpoint (scripts/openBeacon.mjs) as the first
 *  thing in <head>, so the web's launches count like the portal's. */
const webBeacon = () => {
  let beacon = '';
  return {
    name: 'web-open-beacon',
    configResolved(config) {
      // the collector is VITE_ANALYTICS_URL (.env.production) without its /e
      const url = loadEnv(config.mode, process.cwd(), 'VITE_').VITE_ANALYTICS_URL;
      if (config.command === 'build' && url) beacon = openBeacon(url.replace(/\/e$/, ''), buildId(), 'web', defaultSource());
    },
    transformIndexHtml: (html) => (beacon ? html.replace('<head>', `<head>\n    ${beacon}`) : html),
  };
};

export default defineConfig({
  define: buildDefine(),
  plugins: [webBeacon(), preloadPixi(), keepMaps(defaultSource() || 'web'), bundleBudget()],
  server: { port: 5180, host: true, watch: { ignored: WATCH_IGNORED } },
  build: { target: 'es2020', outDir: 'dist', sourcemap: 'hidden', chunkSizeWarningLimit: CHUNK_WARN_KB },
  // 5 s is vitest's default; the sim-heavy tests pass it under the full suite's load on CI
  test: {
    include: ['src/**/*.test.ts', 'server/test/*.test.ts'],
    exclude: [...configDefaults.exclude, ...(process.env.PS_TESTS_APART ? TESTS_APART : [])],
    testTimeout: 30_000,
    setupFiles: ['src/view/testSetup.ts'],
    // `npm run coverage` (nightly.yml): a floor a little under the 2026-12-04 measure (statements
    // 97.3, branches 95.5, functions 97.2, lines 97.9), so a change that drops tests shows red.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts'],
      reporter: ['text-summary'],
      thresholds: { statements: 96.5, branches: 94.5, functions: 96.5, lines: 97 },
    },
  },
});
