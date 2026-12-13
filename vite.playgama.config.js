import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { bundleBudget } from './scripts/bundleBudget.mjs';
import { keepMaps } from './scripts/sourceMaps.mjs';
import { buildDefine } from './scripts/buildId.mjs';
import { WATCH_IGNORED } from './scripts/devWatch.mjs';
import { CHUNK_WARN_KB, preloadPixi } from './scripts/pixiPreload.mjs';

// The Playgama build: `npm run build:playgama` writes dist-playgama/ and zips it into
// potion-siege-playgama.zip (scripts/pack_playgama.py), index.html at the archive's root. Like the
// CrazyGames build (vite.crazygames.config.js), adapted from D:\standing\client\vite.playgama.config.js:
//  1. base './': the portal serves the upload from a path of its choosing;
//  2. the entry is src/main.playgama.ts instead of src/main.ts;
//  3. the Bridge SDK <script async> (Playgama's CDN, its current stable v2) goes right ahead of the
//     entry; async, so the game's art loads while it downloads (bridge.ts waits for it, and its
//     onerror flag tells it at once when the script cannot come);
//  4. playgama-bridge-config.json sits next to index.html, where Bridge reads it from;
//  5. new players are tagged src=playgama (the portal's iframe drops our `?src=`).
// No inline `open_*` beacon: the sandbox's CSP blocks our collector, and the platform counts
// launches itself. The build fails if the HTML was never rewritten, rather than ship a game
// without the SDK (Playgama refuses such a build). The privacy policy, terms and imprint stay on p.gamestao.com.

const SDK_TAG = '<script async src="https://bridge.playgama.com/v2/stable/playgama-bridge.js" onerror="window.__sdkFailed=true"></script>';
const DEFAULT_ENTRY = '/src/main.ts';
const PORTAL_ENTRY = '/src/main.playgama.ts';

/** Interstitials no closer than a minute apart (Bridge's own default, made explicit). The three
 *  leaderboards (src/board/bridgeBoard.ts) run on Playgama's SaaS backend, which the portal
 *  itself has no native board for. The web shop's products (S21) under `payments`. */
export const BRIDGE_CONFIG = {
  advertisement: { minimumDelayBetweenInterstitial: 60 },
  saas: { publicToken: 'cmvpgdscx066aqz0hdg590l59', leaderboards: { platforms: ['playgama', 'qa_tool'] } },
  leaderboards: [{ id: 'daily_challenge' }, { id: 'endless', isMain: true }, { id: 'stars' }],
  // Bridge buys only the ids listed here (wiki api/payments); prices and titles live in the
  // console. The same ids as src/shop/catalog.ts PRODUCTS (src/shop/bridgeConfig.test.ts).
  payments: ['noads', 'starter', 'gems_s', 'gems_m', 'gems_l', 'pass'].map((id) => ({ id })),
};

export function rewritePlaygamaHtml(html) {
  let out = html;
  if (out.includes(DEFAULT_ENTRY)) out = out.replace(DEFAULT_ENTRY, PORTAL_ENTRY);
  if (!out.includes('bridge.playgama.com')) out = out.replace('<script type="module"', `${SDK_TAG}\n    <script type="module"`);
  return out;
}

const playgama = () => {
  let applied = false;
  let outDir = '';
  const apply = (html) => {
    const out = rewritePlaygamaHtml(html);
    if (out.includes(PORTAL_ENTRY) && out.includes('bridge.playgama.com')) applied = true;
    return out;
  };
  return {
    name: 'playgama-html',
    enforce: 'pre',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    // a build reaches the html through transform, dev through transformIndexHtml
    transform(code, id) {
      return id.endsWith('.html') ? apply(code) : null;
    },
    transformIndexHtml: apply,
    configureServer(server) {
      server.middlewares.use('/playgama-bridge-config.json', (_req, res) => {
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(BRIDGE_CONFIG));
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'playgama-bridge-config.json', source: JSON.stringify(BRIDGE_CONFIG, null, 2) });
    },
    closeBundle() {
      if (!applied) throw new Error('vite.playgama.config.js: index.html was never rewritten for Playgama');
      for (const page of ['privacy.html', 'terms.html', 'imprint.html']) rmSync(join(outDir, page), { force: true });
    },
  };
};

process.env.PS_DEFAULT_SRC ??= 'playgama';

export default defineConfig({
  base: './',
  define: buildDefine(),
  plugins: [playgama(), preloadPixi(), keepMaps('playgama'), bundleBudget()],
  server: { port: 5183, host: true, watch: { ignored: WATCH_IGNORED } },
  build: { target: 'es2020', outDir: 'dist-playgama', emptyOutDir: true, sourcemap: 'hidden', chunkSizeWarningLimit: CHUNK_WARN_KB },
});
