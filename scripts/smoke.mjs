// The release smoke test (CI job `smoke`, before any deploy; ota-ios.yml before its upload): each
// built dist is served as it ships and played for SMOKE_SECONDS in headless Chrome
// (playwright-core), all at once. A new player's first battle starts live with no tap (app.ts), so
// a release build needs no dev switch to fight. A build fails on any page error or console error,
// on a request to its own origin that fails, and when no fight is seen: the `first_frame` mark
// boot() sets once the first battle is on screen never comes, or the canvas then holds still.
// It also fails a dist without THIRD-PARTY-NOTICES.txt.
// Adapted from D:\standing\build\smoke.mjs.
// Each portal SDK is a fake served in place of its script (CrazyGames' and Playgama's CDN, Yandex's
// same-origin /sdk.js), the Android shell's bridge a fake put in the page first (and its save
// mirror must hold the save after the fight), and every other outside request (the collector, the
// open beacon) is answered empty, so the test needs no network and sends nothing.
//   npm run smoke                       every dist below (build them first)
//   npm run smoke -- web ios            just those
//   SMOKE_SECONDS=10 npm run smoke
// Chrome is the installed one (channel 'chrome': the CI runner's, a desktop's); nothing is downloaded.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SECONDS = Number(process.env.SMOKE_SECONDS) || 30;

/** Each build: the folder served as the site's root (vite.config.js, vite.crazygames.config.js,
 *  vite.ios.config.js, vite.playgama.config.js, vite.yandex.config.js, vite.android.config.js). */
const TARGETS = {
  web: 'dist', crazygames: 'dist-crazygames', ios: 'dist-ios', playgama: 'dist-playgama', yandex: 'dist-yandex', android: 'dist-android',
};

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.ico': 'image/x-icon', '.txt': 'text/plain',
};

/** A static server for one dist, on a free port. */
function serve(root) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = normalize(join(root, path));
    if (!file.startsWith(root)) return void res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

// The CrazyGames SDK v3 as the game uses it (src/platform/crazygames/sdk.ts): a guest with no
// ads; its data module keeps to localStorage under cg:.
const FAKE_CRAZYGAMES = `(() => {
  const calls = (window.__smokeCalls = []);
  const call = (name) => () => { calls.push(name); };
  window.CrazyGames = { SDK: {
    environment: 'local',
    init: () => Promise.resolve(),
    game: { loadingStart: call('loadingStart'), loadingStop: call('loadingStop'), gameplayStart: call('gameplayStart'),
      gameplayStop: call('gameplayStop'), happytime: call('happytime'), settings: {}, addSettingsChangeListener() {} },
    ad: { requestAd: (type, cb) => setTimeout(() => cb && cb.adError && cb.adError({ code: 'unfilled' }), 0),
      hasAdblock: () => Promise.resolve(false), prefetchAd() {} },
    user: { systemInfo: { countryCode: 'US', locale: 'en-US', device: { type: 'desktop' }, applicationType: 'web' },
      isUserAccountAvailable: false, getUser: () => Promise.resolve(null), addAuthListener() {} },
    banner: { requestBanner: () => Promise.resolve(), clearBanner() {} },
    data: { getItem: (k) => localStorage.getItem('cg:' + k), setItem: (k, v) => localStorage.setItem('cg:' + k, v) },
  } };
})();`;

// Playgama's Bridge v2 as the game uses it (src/platform/playgama/bridge.ts, testBridge.ts): a guest
// with no ads to fill; its storage keeps to localStorage under pg:. Its payments (S21) hold an
// order paid before the tab closed and the ad-free card bought on another device: the settle after
// the first frame has to hand both out and consume only the first (window.__pay, PAY_CHECK).
const FAKE_PLAYGAMA = `(() => {
  const on = () => {};
  const pay = window.__pay = { open: [{ id: 'gems_s', orderId: 'SMOKE-1' }, { id: 'noads', orderId: 'SMOKE-2' }], consumed: [] };
  window.bridge = {
    initialize: () => Promise.resolve(),
    version: '2.9.0',
    platform: { id: 'playgama', language: 'en', isAudioEnabled: true, on, sendMessage() {} },
    storage: {
      get: (keys) => Promise.resolve(keys.map((k) => { const v = localStorage.getItem('pg:' + k); return v === null ? null : JSON.parse(v); })),
      set: (keys, values) => Promise.resolve(keys.forEach((k, i) => localStorage.setItem('pg:' + k, JSON.stringify(values[i])))),
    },
    advertisement: { isRewardedSupported: false, isInterstitialSupported: false, checkAdBlock: () => Promise.resolve(false),
      showRewarded() {}, showInterstitial() {}, on },
    device: { type: 'desktop' },
    player: { id: null, isAuthorized: false },
    analytics: { send() {} },
    leaderboards: { type: 'in_game', setScore: () => Promise.resolve(), getEntries: () => Promise.resolve([]) },
    payments: { isSupported: true,
      getCatalog: () => Promise.resolve([{ id: 'gems_s', price: '0.99 USD' }, { id: 'noads', price: '3.99 USD' }]),
      getPurchases: () => Promise.resolve(pay.open.slice()),
      purchase: () => Promise.reject(new Error('no sheet in the smoke')),
      consumePurchase: (id) => { pay.consumed.push(id); pay.open = pay.open.filter((o) => o.id !== id); return Promise.resolve(); } },
  };
})();`;

// Yandex Games' SDK as the game uses it (src/platform/yandex/ysdk.ts, testYsdk.ts): a guest on .com
// whose ads always fail; its player data keeps to localStorage under ya:. Its signed payments
// hold the same two orders as Playgama's, consumed by token.
const FAKE_YANDEX = `(() => {
  const pay = window.__pay = { open: [{ productID: 'gems_s', purchaseToken: 'smoke-1' }, { productID: 'noads', purchaseToken: 'smoke-2' }], consumed: [] };
  const payments = {
    getCatalog: () => Promise.resolve([{ id: 'gems_s', price: '79 YAN' }, { id: 'noads', price: '319 YAN' }]),
    getPurchases: () => Promise.resolve(Object.assign(pay.open.slice(), { signature: 'smoke' })),
    purchase: () => Promise.reject(new Error('no sheet in the smoke')),
    consumePurchase: (t) => { pay.consumed.push(t); pay.open = pay.open.filter((o) => o.purchaseToken !== t); return Promise.resolve(); },
  };
  const fail = ({ callbacks }) => setTimeout(() => { callbacks?.onError?.(new Error('no ads')); callbacks?.onClose?.(false); }, 0);
  const sdk = {
    environment: { i18n: { lang: 'en', tld: 'com' }, app: { id: '123' } },
    deviceInfo: { type: 'desktop' },
    features: { LoadingAPI: { ready() {} }, GameplayAPI: { start() {}, stop() {} } },
    adv: { showFullscreenAdv: fail, showRewardedVideo: fail },
    getPlayer: () => Promise.resolve({
      getData: () => Promise.resolve(JSON.parse(localStorage.getItem('ya:data') || '{}')),
      setData: (data) => Promise.resolve(localStorage.setItem('ya:data', JSON.stringify(data))),
      isAuthorized: () => false, getUniqueID: () => 'u-guest', getMode: () => 'lite',
    }),
    leaderboards: { setScore: () => Promise.resolve(), getEntries: () => Promise.resolve({ entries: [] }) },
    getPayments: () => Promise.resolve(payments),
    on() {},
  };
  window.YaGames = { init: () => Promise.resolve(sdk) };
})();`;

// The Android shell's bridge v2 (android/.../PSBridge.java, src/platform/android/androidBridge.ts),
// which the shell adds to the page before any script runs: so it is an init script here, not a
// request answered. Its save mirror keeps to window.__kv (what SharedPreferences ps.kv holds); AdMob
// has said no ads (no consent answer offline), reminders were never asked for.
const FAKE_ANDROID = `(() => {
  const kv = (window.__kv = {});
  window.PSAndroid = {
    version: () => 2,
    saved: () => JSON.stringify(kv),
    save: (k, v) => { kv[k] = String(v); },
    openUrl() {},
    languages: () => JSON.stringify(['en-US']),
    device: () => 'smoke Pixel Android 16',
    adState: () => JSON.stringify({ status: 'off', rewarded: false, interstitial: false, privacyOptions: false, error: 'smoke' }),
    showAd() {},
    adPrivacy() {},
    notifyState: () => JSON.stringify({ status: 'unknown' }),
    notifyAsk() {},
    notifySchedule() {},
    notifyCancel() {},
  };
})();`;
/** Scripts a shell puts in the page before the game's own. */
const INIT = { android: FAKE_ANDROID };
/** Shells whose save mirror must hold every mb.* key the page stored by the end of the fight (the
 * first battle writes mb.player, not mb.save yet: what matters is that writes reach the bridge). */
const MIRROR_CHECK = new Set(['android']);

/** Outside scripts answered with a fake. */
const FAKES = [[/^https:\/\/sdk\.crazygames\.com\//, FAKE_CRAZYGAMES], [/^https:\/\/bridge\.playgama\.com\//, FAKE_PLAYGAMA]];
/** Same-origin paths answered with a fake: Yandex serves its SDK from the game's own host. */
const LOCAL_FAKES = { yandex: { '/sdk.js': FAKE_YANDEX } };
/** The line a portal build logs once its SDK is up, so a pass shows the fake was the one in use. */
const SDK_UP = { playgama: /Playgama Bridge: playgama,/, yandex: /Yandex SDK: up,/ };

/** What the settle after the first frame must have consumed (the paid gems; the ad-free card is
 *  kept), and the text the saved game must then hold (the card owned again). */
const PAY_CHECK = { playgama: { consumed: ['gems_s'] }, yandex: { consumed: ['smoke-1'] } };
/** Whether the save kept in localStorage owns the ad-free card (iapSave: iap.owned). */
// (a save kept as a string inside the host's JSON has its quotes escaped)
const ownsNoads = () => Object.keys(localStorage).some((k) => /owned\\*":\[[^\]]*noads/.test(localStorage.getItem(k) ?? ''));

/** When the first battle frame was on screen (ms after navigation), or null. */
const firstFrame = () => performance.getEntriesByName('first_frame')[0]?.startTime ?? null;

async function smoke(browser, name, root) {
  const dir = resolve(ROOT, root);
  const problems = [];
  if (!existsSync(join(dir, 'index.html'))) return { name, problems: [`${root}/ is not built`], ms: 0 };
  // the bundled libraries' licences travel with every build (public/)
  if (!existsSync(join(dir, 'THIRD-PARTY-NOTICES.txt'))) problems.push(`${root}/THIRD-PARTY-NOTICES.txt is missing`);
  const server = await serve(dir);
  const origin = `http://127.0.0.1:${server.address().port}`;
  // a phone in portrait, as most players see it
  const context = await browser.newContext({ viewport: { width: 405, height: 720 }, deviceScaleFactor: 1, locale: 'en-US' });
  if (INIT[name]) await context.addInitScript({ content: INIT[name] });
  const page = await context.newPage();
  const outside = new Set();
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(origin)) {
      const local = LOCAL_FAKES[name]?.[new URL(url).pathname];
      return local ? route.fulfill({ status: 200, contentType: 'text/javascript', body: local }) : route.continue();
    }
    const fake = FAKES.find(([re]) => re.test(url));
    if (fake) return route.fulfill({ status: 200, contentType: 'text/javascript', body: fake[1] });
    outside.add(new URL(url).host);
    return route.fulfill({ status: 204, body: '' });
  });
  page.on('pageerror', (err) => problems.push(`page error: ${err.stack ?? err.message}`));
  let sdkUp = !SDK_UP[name];
  page.on('console', (msg) => {
    if (SDK_UP[name]?.test(msg.text())) sdkUp = true;
    if (msg.type() === 'error') problems.push(`console error: ${msg.text()} ${msg.location().url ?? ''}:${msg.location().lineNumber ?? ''}`);
  });
  page.on('requestfailed', (req) => {
    if (req.url().startsWith(origin)) problems.push(`request failed: ${req.url()} ${req.failure()?.errorText ?? ''}`);
  });
  page.on('response', (res) => {
    if (res.url().startsWith(origin) && res.status() >= 400) problems.push(`HTTP ${res.status()}: ${res.url()}`);
  });
  const start = Date.now();
  let fought = null;
  let moving = false;
  try {
    await page.goto(`${origin}/`, { waitUntil: 'load', timeout: 30_000 });
    const end = start + SECONDS * 1000;
    let last = null;
    while (Date.now() < end) {
      await page.waitForTimeout(1000);
      if (fought === null) fought = await page.evaluate(firstFrame);
      else if (!moving) {
        // two looks at the canvas a second apart: a drawn fight never holds still
        const shot = (await page.locator('canvas').first().screenshot()).toString('base64');
        moving = last !== null && shot !== last;
        last = shot;
      }
    }
  } catch (err) {
    problems.push(`smoke: ${err.message}`);
  }
  if (fought === null) problems.push(`no fight within ${SECONDS} s: the first battle frame never came`);
  else if (!moving) problems.push('the fight never moved on the canvas');
  if (!sdkUp) problems.push(`the ${name} SDK never came up (no ${SDK_UP[name]} on the console)`);
  if (PAY_CHECK[name]) {
    const pay = await page.evaluate(() => window.__pay).catch(() => null);
    const want = PAY_CHECK[name].consumed;
    if (JSON.stringify(pay?.consumed) !== JSON.stringify(want)) problems.push(`settle consumed ${JSON.stringify(pay?.consumed)}, not ${JSON.stringify(want)}`);
    if (!(await page.evaluate(ownsNoads).catch(() => false))) problems.push('the ad-free card was not restored into the save');
  }
  if (MIRROR_CHECK.has(name)) {
    const keys = await page.evaluate(() => ({ kept: Object.keys(window.__kv ?? {}), local: Object.keys(localStorage) })).catch(() => null);
    const missing = keys?.local.filter((k) => k.startsWith('mb.') && !keys.kept.includes(k)) ?? ['(page gone)'];
    if (!keys?.kept.length) problems.push("the shell's save mirror stayed empty");
    else if (missing.length) problems.push(`the shell's save mirror lacks ${missing.join(', ')} (it holds ${JSON.stringify(keys.kept)})`);
  }
  // the page stays open: closing Chrome's contexts can take longer than the test (main exits instead)
  server.closeAllConnections();
  return { name, problems, outside: [...outside], fought, ms: Date.now() - start };
}

async function main() {
  const asked = process.argv.slice(2);
  const unknown = asked.filter((n) => !TARGETS[n]);
  if (unknown.length) throw new Error(`unknown build ${unknown.join(', ')}; one of ${Object.keys(TARGETS).join(', ')}`);
  const names = asked.length ? asked : Object.keys(TARGETS);
  const t0 = Date.now();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = await Promise.all(names.map((n) => smoke(browser, n, TARGETS[n])));
  let failed = 0;
  for (const r of results) {
    const seen = r.fought !== null && r.fought !== undefined ? `, fighting from ${(r.fought / 1000).toFixed(1)} s` : '';
    const head = `${r.problems.length ? 'FAIL' : 'ok  '} ${r.name.padEnd(11)} ${(r.ms / 1000).toFixed(1)} s${seen}`;
    console.log(r.outside?.length ? `${head}  (answered empty: ${r.outside.join(', ')})` : head);
    for (const p of r.problems.slice(0, 10)) console.log(`       ${p}`);
    if (r.problems.length) failed++;
  }
  console.log(`smoke: ${names.length - failed}/${names.length} builds fought cleanly in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
