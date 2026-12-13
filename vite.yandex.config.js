import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { bundleBudget } from './scripts/bundleBudget.mjs';
import { keepMaps } from './scripts/sourceMaps.mjs';
import { buildDefine } from './scripts/buildId.mjs';
import { WATCH_IGNORED } from './scripts/devWatch.mjs';
import { CHUNK_WARN_KB, preloadPixi } from './scripts/pixiPreload.mjs';
import { DEV_SDK_STUB, isYandexHtml, rewriteYandexHtml } from './scripts/yandexHtml.mjs';

// The Yandex Games build: `npm run build:yandex` writes dist-yandex/ and zips it into
// potion-siege-yandex.zip (scripts/pack_yandex.py), index.html at the archive's root, for the
// draft's archive field in the Yandex Games console. Like the Playgama build:
//  1. base './': Yandex serves the upload from a path of its choosing;
//  2. the entry is src/main.yandex.ts instead of src/main.ts;
//  3. Yandex's SDK, <script src="/sdk.js">, goes right ahead of the entry (scripts/yandexHtml.mjs);
//  4. new players are tagged src=yandex.
// No inline `open_*` beacon and no collector: Yandex's CSP blocks hosts its console has not
// approved (COLLECTOR_ON_YANDEX in src/platform/yandex/YandexPlatform.ts). privacy.html, terms.html and
// imprint.html are left out: Yandex allows no links out of the game. The build fails if the HTML was never rewritten.
//
// Local play: `npm run dev:yandex` alone runs the game as plain web (DEV_SDK_STUB); for Yandex's
// mocks of ads, player data and boards put the SDK's dev proxy in front of it:
//   npx @yandex-games/sdk-dev-proxy -h localhost:5185 --dev-mode=true

// `npm run dev:yandex` and `preview:yandex` answer /sdk.js with a stub, so the page loads without it.
const serveStub = (server) => {
  server.middlewares.use('/sdk.js', (_req, res) => {
    res.setHeader('content-type', 'text/javascript');
    res.end(DEV_SDK_STUB);
  });
};

const yandex = () => {
  let applied = false;
  let outDir = '';
  const apply = (html) => {
    const out = rewriteYandexHtml(html);
    if (isYandexHtml(out)) applied = true;
    return out;
  };
  return {
    name: 'yandex-html',
    enforce: 'pre',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    // a build reaches the html through transform, dev through transformIndexHtml
    transform(code, id) {
      return id.endsWith('.html') ? apply(code) : null;
    },
    transformIndexHtml: apply,
    configureServer: serveStub,
    configurePreviewServer: serveStub,
    closeBundle() {
      if (!applied) throw new Error('vite.yandex.config.js: index.html was never rewritten for Yandex');
      for (const page of ['privacy.html', 'terms.html', 'imprint.html']) rmSync(join(outDir, page), { force: true });
    },
  };
};

process.env.PS_DEFAULT_SRC ??= 'yandex';

export default defineConfig({
  base: './',
  define: buildDefine(),
  plugins: [yandex(), preloadPixi(), keepMaps('yandex'), bundleBudget()],
  server: { port: 5185, host: true, watch: { ignored: WATCH_IGNORED } },
  build: { target: 'es2020', outDir: 'dist-yandex', emptyOutDir: true, sourcemap: 'hidden', chunkSizeWarningLimit: CHUNK_WARN_KB },
});
