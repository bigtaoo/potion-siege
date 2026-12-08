// Visual regression: about twenty screens of the game, drawn the same way every time, against
// baseline images. `npm run visual` (the nightly-browser workflow runs it).
//   npm run visual                     every scene, compared with visual/<os>/
//   npm run visual -- --update         every scene, written as the new baselines
//   npm run visual -- home-en win      only scenes whose name holds one of these
//   npm run visual -- --keep           and every scene's picture and diff, not just the failing ones'
// It starts Vite's dev server (window.__game is a DEV build's only), opens each scene in a fresh
// page of headless Chrome (playwright-core, the installed one, software WebGL) and drives the game
// from scripts/visualPage.mjs: a veteran's save, Math.random from a seed, a clock that stands
// still, and the game's frames stepped 1/30 s at a time by hand once the art is in. The canvas is
// then compared in 8 px blocks (scripts/png.mjs): a scene fails when more than FAIL_SHARE of its
// blocks moved colour by more than BLOCK_LIMIT. Each failing scene leaves its picture and a diff
// (the baseline in grey, moved blocks red) in reports/visual/, with report.md and report.json.
// Baselines are per OS (system fonts draw the text): visual/win32/ is what the nightly runner
// (windows-latest) compares with. A missing baseline fails the scene and leaves its picture.
// The text is in system fonts, so a new Windows image on the runner can move them: refresh the
// baselines from the workflow's own pictures (run it by hand with `update`, see the workflow).

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { BLOCK, BLOCK_LIMIT, FAIL_SHARE, compareImages, decodePng, encodePng } from './png.mjs';
import { pageInit, runScene, veteranSave } from './visualPage.mjs';
import { SCENES, SIZES } from './visualScenes.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PORT = Number(process.env.PORT ?? 5301);
const BASE = join(ROOT, 'visual', process.env.VISUAL_OS ?? process.platform);
const OUT = join(ROOT, process.env.OUT ?? 'reports/visual');
/** The seed of Math.random and the day the game thinks it is (a Monday, noon UTC). */
const SEED = 609;
const T0 = Date.UTC(2026, 11, 7, 12, 0, 0);

const args = process.argv.slice(2);
const update = args.includes('--update');
/** --keep: every scene's picture and diff land in reports/visual/, not just the failing ones'. */
const keep = args.includes('--keep');
const filters = args.filter((a) => !a.startsWith('--'));
const scenes = SCENES.filter((s) => !filters.length || filters.some((f) => s.name.includes(f)));
if (!scenes.length) throw new Error(`no scene matches ${filters.join(', ')}; the scenes: ${SCENES.map((s) => s.name).join(', ')}`);

/** Our own dev server, once it says it is up: with --strictPort it stops when PORT is taken (another
 *  checkout's `npm run visual`, say), and whatever answers there then is not this code. */
async function startVite() {
  const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort'], { cwd: ROOT });
  let said = '';
  let ready = false;
  let exit = null;
  vite.stdout.on('data', (d) => {
    if (!ready) said += d;
    ready ||= /ready in|Local:/.test(said);
  });
  vite.stderr.on('data', (d) => (said += d));
  vite.on('exit', (code) => (exit = code ?? 'signal'));
  const origin = `http://localhost:${PORT}`;
  for (let i = 0; ; i++) {
    if (exit !== null) {
      const why = said.split('\n').find((l) => /error/i.test(l))?.trim() ?? '';
      throw new Error(`the dev server stopped (exit ${exit}); is port ${PORT} taken by another one? ${why}`);
    }
    if (ready) {
      try {
        if ((await fetch(origin)).ok) return { vite, origin };
      } catch {
        // up but not answering yet: ask again
      }
    }
    if (i > 150) {
      vite.kill();
      throw new Error('the dev server never came up');
    }
    await new Promise((r) => setTimeout(r, 200));
  }
}

/** A context that answers every outside request empty: nothing leaves the machine. */
async function newContext(browser, origin, size, locale, save) {
  const context = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 1, locale, timezoneId: 'UTC' });
  await context.addInitScript({ content: `(${pageInit})(${JSON.stringify({ seed: SEED, t0: T0, save })});` });
  await context.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.fulfill({ status: 204, body: '' })));
  return context;
}

/** The save every scene starts from, made by the game's own code in a page of the dev server. */
async function makeSave(browser, origin) {
  const context = await newContext(browser, origin, 'portrait', 'en-US', null);
  const page = await context.newPage();
  await page.goto(`${origin}/THIRD-PARTY-NOTICES.txt`);
  const save = await page.evaluate(`(${veteranSave})()`);
  await context.close();
  return save;
}

async function shoot(browser, origin, save, scene) {
  const context = await newContext(browser, origin, scene.size, scene.locale, save);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`${origin}/?lang=${scene.lang}&quality=high`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => window.__game && performance.getEntriesByName('first_frame').length > 0, null, { timeout: 60_000 });
    const { png, ...state } = await page.evaluate(`(${runScene})(${JSON.stringify(scene)})`);
    return { png: Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'), state, errors };
  } finally {
    await context.close();
  }
}

/** A scene's result for its picture; `broken` (a page error, the wrong screen) never becomes a
 *  baseline: --update then leaves the old file and only keeps the picture in reports/visual/. */
function judge(scene, png, broken) {
  const file = join(BASE, `${scene.name}.png`);
  if (update && broken) {
    writeFileSync(join(OUT, `${scene.name}.png`), png);
    return { name: scene.name, status: 'not written' };
  }
  if (update) {
    writeFileSync(file, png);
    return { name: scene.name, status: 'written' };
  }
  if (!existsSync(file)) {
    writeFileSync(join(OUT, `${scene.name}.png`), png);
    return { name: scene.name, status: 'no baseline' };
  }
  const cmp = compareImages(decodePng(readFileSync(file)), decodePng(png));
  const failed = cmp.share > FAIL_SHARE;
  if (failed || keep) {
    writeFileSync(join(OUT, `${scene.name}.png`), png);
    if (cmp.diff) writeFileSync(join(OUT, `${scene.name}.diff.png`), encodePng(cmp.diff));
  }
  const result = { name: scene.name, status: failed ? 'changed' : 'same', share: cmp.share, blocks: cmp.blocks, worst: cmp.worst };
  return cmp.sizeMismatch ? { ...result, size: cmp.sizeMismatch } : result;
}

function report(results, secs) {
  const pct = (x) => `${(x * 100).toFixed(2)}%`;
  const lines = [
    `# Visual regression, ${new Date().toISOString()}`,
    '',
    `${BLOCK} px blocks, a block moved when a channel's mean moved by more than ${BLOCK_LIMIT}; a scene fails above ${pct(FAIL_SHARE)} of its blocks.`,
    `Baselines: visual/${process.env.VISUAL_OS ?? process.platform}/. ${results.length} scenes in ${secs.toFixed(0)} s.`,
    '',
    '| scene | result | blocks moved | largest move |',
    '|---|---|---|---|',
    ...results.map((r) => {
      const status = `${r.status}${r.error ? `: ${r.error}` : ''}${r.size ? ` (${r.size})` : ''}`;
      return `| ${r.name} | ${status} | ${r.share === undefined ? '' : `${r.blocks} (${pct(r.share)})`} | ${r.worst ?? ''} |`;
    }),
  ];
  writeFileSync(join(OUT, 'report.md'), `${lines.join('\n')}\n`);
  writeFileSync(join(OUT, 'report.json'), `${JSON.stringify(results, null, 2)}\n`);
}

async function main() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  mkdirSync(BASE, { recursive: true });
  const t0 = Date.now();
  const { vite, origin } = await startVite();
  const flags = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: flags });
  const results = [];
  try {
    const save = await makeSave(browser, origin);
    for (const scene of scenes) {
      let result;
      try {
        const { png, state, errors } = await shoot(browser, origin, save, scene);
        const right = scene.expect(state);
        result = judge(scene, png, errors.length > 0 || !right);
        if (errors.length) result = { ...result, status: 'page error', error: errors[0] };
        else if (!right) result = { ...result, status: 'wrong screen', error: JSON.stringify(state) };
      } catch (err) {
        result = { name: scene.name, status: 'failed', error: err.message.split('\n')[0] };
      }
      results.push(result);
      const extra = result.share === undefined ? '' : `  ${result.blocks} blocks (${(result.share * 100).toFixed(2)}%), worst ${result.worst}`;
      console.log(`${result.status.padEnd(12)} ${scene.name}${extra}${result.error ? `  ${result.error}` : ''}`);
    }
  } finally {
    await browser.close();
    vite.kill();
  }
  report(results, (Date.now() - t0) / 1000);
  const bad = results.filter((r) => !['same', 'written'].includes(r.status));
  console.log(`visual: ${results.length - bad.length}/${results.length} scenes ${update ? 'written' : 'as before'}; report in ${OUT}`);
  process.exit(bad.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
