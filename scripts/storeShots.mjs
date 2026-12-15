// The store screenshots: five App Store pictures at both iPhone sizes and one CrazyGames picture
// per language, and a contact sheet per language to look them over. `npm run store-shots`.
//   npm run store-shots                    all 15 languages
//   npm run store-shots -- en zh           only these
//   npm run store-shots -- en --only boss  only the scenes whose name holds `boss`
//   npm run store-shots -- en --landscape  every scene at 1920x1080 (web catalogs' galleries)
// Out: ref/store-shots/<lang>/ (gitignored, OUT= moves it) and ref/store-shots/sheets/<lang>.png.
// Like the visual test (scripts/visual.mjs) it drives a DEV build in headless Chrome with a
// still clock and seeded dice, so a language's pictures differ from another's only in the words;
// the save (scripts/storeShotsPage.mjs) is a chapter-3 player with all fifteen potions.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startVite } from './devServer.mjs';
import { pageInit } from './visualPage.mjs';
import { runStoreScene, storeSave } from './storeShotsPage.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PORT = Number(process.env.PORT ?? 5302);
const OUT = process.env.OUT ?? join(ROOT, 'ref', 'store-shots');
const SEED = 609;
const T0 = Date.UTC(2026, 11, 7, 12, 0, 0);

const LANGS = ['en', 'zh', 'de', 'fr', 'es', 'it', 'pt', 'pl', 'ru', 'ja', 'ko', 'vi', 'tr', 'th', 'id'];
const LOCALES = {
  en: 'en-US', zh: 'zh-CN', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pt: 'pt-BR', pl: 'pl-PL',
  ru: 'ru-RU', ja: 'ja-JP', ko: 'ko-KR', vi: 'vi-VN', tr: 'tr-TR', th: 'th-TH', id: 'id-ID',
};

/** The phones: CSS pixels at 3x, the App Store's 6.5" and 6.9" sizes. */
const PHONES = [
  { name: 'appstore_6.5in_1242x2688', width: 414, height: 896, dpr: 3 },
  { name: 'appstore_6.9in_1290x2796', width: 430, height: 932, dpr: 3 },
];
const DESKTOP = { name: 'crazygames_1920x1080', width: 1920, height: 1080, dpr: 1 };

const LINEUP = ['fire', 'ice', 'lightning', 'poison'];
const NEW_LINEUP = ['light', 'tide', 'amber', 'vine'];
/** The five App Store scenes, in their store order, and the CrazyGames one. */
const SCENES = [
  { name: '1_battle', kind: 'battle', stage: 24, wave: 6, into: 14, lineup: LINEUP, expect: (s) => !s.menu && !s.overlay && s.result === null },
  { name: '2_skills', kind: 'skills', stage: 24, wave: 6, into: 14, lineup: NEW_LINEUP, expect: (s) => !s.menu && s.overlay && s.result === null },
  { name: '3_boss', kind: 'boss', stage: 30, after: 240, lineup: LINEUP, expect: (s) => !s.menu && s.result === null },
  { name: '4_potions', kind: 'home', tab: 'potions', expect: (s) => s.menu && s.tab === 'potions' },
  { name: '5_chapters', kind: 'home', tab: 'battle', panel: 'chapters', expect: (s) => s.menu && s.tab === 'battle' },
];
const DESKTOP_SCENE = { ...SCENES[0], name: 'battle' };
/** --landscape: the five at 1920x1080, two more pages a wide screen has room for, and seven for galleries. */
const WIDE_SCENES = [
  ...SCENES,
  { name: '6_workshop', kind: 'home', tab: 'workshop', expect: (s) => s.menu && s.tab === 'workshop' },
  { name: '7_codex', kind: 'home', tab: 'codex', expect: (s) => s.menu && s.tab === 'codex' },
  // every chapter's boss on its own field, a late battle and two of the late pages: more for a gallery
  ...[['8_boss_tank', 10], ['9_boss_clock', 20], ['10_boss_anvil', 40], ['11_boss_gear', 50]].map(([name, stage]) => ({
    name, kind: 'boss', stage, after: 240, lineup: stage > 30 ? NEW_LINEUP : LINEUP, expect: (s) => !s.menu && s.result === null,
  })),
  { name: '12_battle_ch5', kind: 'battle', stage: 46, wave: 4, into: 16, lineup: NEW_LINEUP, expect: (s) => !s.menu && !s.overlay && s.result === null },
  { name: '13_gear_king', kind: 'home', tab: 'codex', panel: 'gear', expect: (s) => s.menu },
  { name: '14_challenge', kind: 'home', tab: 'battle', panel: 'challenge', expect: (s) => s.menu },
];

const args = process.argv.slice(2);
const onlyAt = args.indexOf('--only');
const landscape = args.includes('--landscape');
const only = onlyAt >= 0 ? args[onlyAt + 1] : null;
const words = args.filter((a, i) => !a.startsWith('--') && (onlyAt < 0 || i !== onlyAt + 1));
const langs = words.filter((a) => LANGS.includes(a));
const unknown = words.filter((a) => !LANGS.includes(a));
if (unknown.length) throw new Error(`not a language: ${unknown.join(', ')}; the languages: ${LANGS.join(' ')}`);

async function shoot(browser, origin, save, lang, device, scene) {
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: device.dpr,
    locale: LOCALES[lang],
    timezoneId: 'UTC',
  });
  await context.addInitScript({ content: `(${pageInit})(${JSON.stringify({ seed: SEED, t0: T0, save })});` });
  await context.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.fulfill({ status: 204, body: '' })));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`${origin}/?lang=${lang}&quality=high`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => window.__game && performance.getEntriesByName('first_frame').length > 0, null, { timeout: 120_000 });
    const { png, ...state } = await page.evaluate(`(${runStoreScene})(${JSON.stringify(scene)})`);
    const want = [device.width * device.dpr, device.height * device.dpr];
    if (errors.length) throw new Error(`page error: ${errors[0]}`);
    if (!scene.expect(state)) throw new Error(`wrong screen: ${JSON.stringify(state)}`);
    if (state.size[0] !== want[0] || state.size[1] !== want[1]) throw new Error(`canvas ${state.size.join('x')}, not ${want.join('x')}`);
    return Buffer.from(png.slice(png.indexOf(',') + 1), 'base64');
  } finally {
    await context.close();
  }
}

/** One language's pictures side by side, drawn by Chrome itself from an HTML page. */
async function sheet(browser, lang, files) {
  const page = await browser.newPage({ viewport: { width: 1900, height: 1200 }, deviceScaleFactor: 1 });
  const img = (f, cls) => `<img class="${cls}" src="data:image/png;base64,${f.png.toString('base64')}">`;
  const phones = files.filter((f) => f.name.startsWith(PHONES[1].name));
  const desk = files.find((f) => f.name.startsWith(DESKTOP.name));
  const html = `<body style="margin:0;padding:12px;background:#1b1f2a;font:600 28px system-ui;color:#f3dfb0">
    <div>Potion Siege · ${lang} · App Store 1290x2796 (${phones.length}) + CrazyGames 1920x1080</div>
    <div style="display:flex;gap:12px;margin:10px 0">${phones.map((f) => img(f, 'p')).join('')}</div>
    ${desk ? img(desk, 'd') : ''}
    <style>.p{width:366px}.d{width:1876px}</style></body>`;
  await page.setContent(html);
  const out = await page.screenshot({ fullPage: true });
  await page.close();
  return out;
}

async function main() {
  const { vite, origin } = await startVite(ROOT, PORT);
  const flags = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: flags });
  const failed = [];
  const t0 = Date.now();
  try {
    const context = await browser.newContext();
    await context.addInitScript({ content: `(${pageInit})(${JSON.stringify({ seed: SEED, t0: T0, save: null })});` });
    const page = await context.newPage();
    await page.goto(`${origin}/THIRD-PARTY-NOTICES.txt`);
    const save = await page.evaluate(`(${storeSave})()`);
    await context.close();
    mkdirSync(join(OUT, 'sheets'), { recursive: true });
    for (const lang of langs.length ? langs : LANGS) {
      const dir = join(OUT, lang);
      mkdirSync(dir, { recursive: true });
      const jobs = landscape
        ? WIDE_SCENES.map((s) => [DESKTOP, s, `landscape_1920x1080_${s.name}`])
        : [...PHONES.flatMap((d) => SCENES.map((s) => [d, s, `${d.name}_${s.name}`])), [DESKTOP, DESKTOP_SCENE, DESKTOP.name]];
      const files = [];
      for (const [device, scene, name] of jobs) {
        if (only && !name.includes(only)) continue;
        const t = Date.now();
        try {
          const png = await shoot(browser, origin, save, lang, device, scene);
          writeFileSync(join(dir, `${name}.png`), png);
          files.push({ name, png });
          console.log(`ok     ${lang} ${name}  ${((Date.now() - t) / 1000).toFixed(0)} s`);
        } catch (err) {
          failed.push(`${lang} ${name}`);
          console.log(`FAIL   ${lang} ${name}  ${err.message.split('\n')[0]}`);
        }
      }
      if (!only && !landscape && files.length) writeFileSync(join(OUT, 'sheets', `${lang}.png`), await sheet(browser, lang, files));
    }
  } finally {
    await browser.close();
    vite.kill();
  }
  const said = failed.length ? `${failed.length} failed (${failed.join(', ')})` : 'all written';
  console.log(`store-shots: ${said} in ${((Date.now() - t0) / 60000).toFixed(1)} min; ${OUT}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
