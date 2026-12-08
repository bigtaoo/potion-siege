// The main chunk's gzip budget: every build (vite.*.config.js) fails when the entry chunk, which
// the first frame waits for (Pixi's core and the game, docs/perf.md "Boot bytes"), grows past it
// once gzipped. About 286 KB on 2026-12-07, 305 KB on 2026-12-08 (docs/perf.md "Budget" says what
// raised it to 318); Vite's own chunk warning (CHUNK_WARN_KB,
// scripts/pixiPreload.mjs) only ever warned. Raise the budget on purpose, with a line in
// docs/perf.md saying what the bytes bought; never to let a build through. A build with
// `--minify false` (the dev build npm run framecost measures) only reports: unminified bytes say
// nothing about what players load.
import { gzipSync } from 'node:zlib';

export const MAIN_GZIP_BUDGET_KB = 318;

/** The budget a build holds to: MAIN_GZIP_BUDGET_KB, or a smaller PS_GZIP_BUDGET_KB to try one (never a larger: CI is the guard). */
export const gzipBudgetKB = (env = process.env) => {
  const n = Number(env.PS_GZIP_BUDGET_KB);
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAIN_GZIP_BUDGET_KB) : MAIN_GZIP_BUDGET_KB;
};

/** `code` gzipped at level 9 (what a CDN sends at most), in KB of 1000 bytes like Vite's report. */
export const gzipKB = (code) => gzipSync(code, { level: 9 }).length / 1000;

/** The entry chunk and its gzip size, or null for a bundle without an entry chunk. */
export function mainChunk(bundle) {
  const c = Object.values(bundle).find((x) => x.type === 'chunk' && x.isEntry);
  return c ? { file: c.fileName, kb: gzipKB(c.code) } : null;
}

/** '' when `main` fits `budget`, else the error a build fails with. */
export function overBudget(main, budget) {
  if (!main || main.kb <= budget) return '';
  return `${main.file} is ${main.kb.toFixed(1)} KB gzipped, over the ${budget} KB budget (scripts/bundleBudget.mjs)`;
}

/** The plugin: checks the entry chunk once its final (minified) code is in the bundle; an
 *  unminified build only gets a warning. */
export function bundleBudget(budget = gzipBudgetKB()) {
  let log = (_msg) => {};
  let warn = (_msg) => {};
  let minified = true;
  return {
    name: 'bundle-budget',
    apply: 'build',
    configResolved(config) {
      log = (msg) => config.logger.info(msg);
      warn = (msg) => config.logger.warn(msg);
      minified = config.build?.minify !== false;
    },
    generateBundle(_options, bundle) {
      const main = mainChunk(bundle);
      const err = overBudget(main, budget);
      if (err && minified) this.error(err);
      if (err) return warn(`${err}; not held to it, the build is unminified`);
      if (main) log(`${main.file}: ${main.kb.toFixed(1)} KB gzipped of a ${budget} KB budget`);
    },
  };
}
