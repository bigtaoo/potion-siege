import { defineConfig, loadEnv } from 'vite';
import { bundleBudget } from './scripts/bundleBudget.mjs';
import { keepMaps } from './scripts/sourceMaps.mjs';
import { CHUNK_WARN_KB, preloadPixi } from './scripts/pixiPreload.mjs';
import { buildDefine, buildId, defaultSource } from './scripts/buildId.mjs';
import { WATCH_IGNORED } from './scripts/devWatch.mjs';
import { openBeacon } from './scripts/openBeacon.mjs';

// The Android build: `npm run build:android` writes dist-android/, which `npx cap sync android`
// copies into the Capacitor shell (capacitor.config.ts, docs/android.md). vite.ios.config.js with
// src/main.android.ts as its entry and the `open_*` beacon as host android (the page is
// https://android.gamestao.com, set in capacitor.config.ts, which the beacon counts).

const DEFAULT_ENTRY = '/src/main.ts';
const ANDROID_ENTRY = '/src/main.android.ts';

const androidHtml = () => {
  let applied = false;
  let beacon = '';
  const apply = (html) => {
    let out = html.replace(DEFAULT_ENTRY, ANDROID_ENTRY);
    if (beacon && !out.includes('/b?h=android')) out = out.replace('<head>', `<head>\n    ${beacon}`);
    if (out.includes(ANDROID_ENTRY)) applied = true;
    return out;
  };
  return {
    name: 'android-html',
    enforce: 'pre',
    configResolved(config) {
      // the collector is VITE_ANALYTICS_URL (.env.production) without its /e
      const url = loadEnv(config.mode, process.cwd(), 'VITE_').VITE_ANALYTICS_URL;
      if (config.command === 'build' && url) beacon = openBeacon(url.replace(/\/e$/, ''), buildId(), 'android', defaultSource());
    },
    transform(code, id) {
      return id.endsWith('.html') ? apply(code) : null;
    },
    transformIndexHtml: apply,
    closeBundle() {
      if (!applied) throw new Error('vite.android.config.js: index.html was never rewritten for the Android entry');
    },
  };
};

export default defineConfig({
  base: './',
  define: buildDefine(),
  plugins: [androidHtml(), preloadPixi(), keepMaps('android'), bundleBudget()],
  server: { port: 5183, host: true, watch: { ignored: WATCH_IGNORED } },
  // Android 7 (minSdk 24) updates its WebView from the Play Store; Chrome 87 is a safe floor
  build: { target: ['es2020', 'chrome87'], outDir: 'dist-android', emptyOutDir: true, sourcemap: 'hidden', chunkSizeWarningLimit: CHUNK_WARN_KB },
});
