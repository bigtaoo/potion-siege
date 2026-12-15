// The store trailer, landscape 1920x1080 at 30 fps, no sound: `npm run trailer`.
//   npm run trailer                       frames and the video, in English
//   npm run trailer -- --end cover.png    hold this picture for the last 2.5 s
//   npm run trailer -- --lang de          another language
//   npm run trailer -- --gameplay         a plain play video (~60 s, three long takes, no cuts inside them)
// Out: ref/store/trailer/ (gitignored, OUT= moves it): frames/ and trailer_1920x1080_<lang>.mp4
// (gameplay_1920x1080_<lang>.mp4 with --gameplay).
// Like the store screenshots (scripts/storeShots.mjs) it drives a DEV build in headless Chrome with
// a still clock and seeded dice, on the chapter-3 save with all fifteen potions; every frame is
// taken from the canvas after the game's own tick and render, so nothing is dropped or sped up.
// The shots open on a fight (a boss and a cast) rather than a title: the first seconds sell it.

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startVite } from './devServer.mjs';
import { pageInit } from './visualPage.mjs';
import { storeSave } from './storeShotsPage.mjs';
import { trailerInit } from './trailerPage.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PORT = Number(process.env.PORT ?? 5303);
const OUT = process.env.OUT ?? join(ROOT, 'ref', 'store', 'trailer');
const SEED = 609;
const T0 = Date.UTC(2026, 11, 7, 12, 0, 0);
const FPS = 30;
const END_HOLD = 2.5;

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const LANG = flag('--lang') ?? 'en';
const END = flag('--end');
const GAMEPLAY = args.includes('--gameplay');

const CLASSIC = ['fire', 'ice', 'lightning', 'poison'];
const NEW = ['light', 'tide', 'amber', 'vine'];
/** The cut, in order: where each battle starts (battle) and how it is played on screen (play). */
const SHOTS = [
  // the hook: a boss in the middle of the wall's fire, and the commander's bomb on it
  { name: 'boss', battle: { stage: 30, lineup: CLASSIC, boss: 1, into: 6, keepWall: true }, play: { n: 105, every: 6, castAt: 20, keepWall: true } },
  // summon and merge: the wall filling up and pairs fusing into stronger bottles
  { name: 'merge', battle: { stage: 24, lineup: CLASSIC, wave: 2, into: 2, keepWall: true }, play: { n: 150, every: 4, rich: true, keepWall: true } },
  // an upgrade: three skill cards, one taken
  { name: 'cards', play: { n: 105, every: 6, upgradeAt: 8, cards: 50, keepWall: true } },
  // the new potions on a busy wave
  { name: 'new', battle: { stage: 28, lineup: NEW, wave: 6, into: 10, keepWall: true }, play: { n: 180, every: 6, castAt: 90, rich: true, keepWall: true } },
  // the finale: a boss's last stand, its fall and the win
  {
    name: 'win',
    battle: { stage: 20, lineup: CLASSIC, boss: 2, bossAt: 0.35, keepWall: true },
    play: { n: 330, every: 6, castAt: 10, rich: true, keepWall: true, untilWin: 75 },
  },
];

/** --gameplay: a battle as a player sees it, in three long takes: its opening, the boss, the win. */
const GAMEPLAY_SHOTS = [
  {
    name: 'opening',
    battle: { stage: 24, lineup: CLASSIC, wave: 1, into: 0, keepWall: true },
    play: { n: 600, every: 10, rich: true, keepWall: true },
  },
  {
    name: 'boss',
    battle: { stage: 30, lineup: NEW, boss: 1, into: 2, keepWall: true },
    play: { n: 600, every: 6, castAt: 240, upgradeAt: 420, cards: 45, rich: true, keepWall: true },
  },
  {
    name: 'win',
    battle: { stage: 20, lineup: CLASSIC, boss: 2, bossAt: 0.45, keepWall: true },
    play: { n: 600, every: 6, castAt: 30, rich: true, keepWall: true, untilWin: 90 },
  },
];

async function record(page, dir) {
  let at = 0;
  for (const shot of GAMEPLAY ? GAMEPLAY_SHOTS : SHOTS) {
    const t = Date.now();
    if (shot.battle) {
      const s = await page.evaluate((b) => window.__trailer.battle(b), shot.battle);
      const pct = (x) => `${(x * 100).toFixed(0)}%`;
      console.log(`  ${shot.name}: wave ${s.wave}, ${(s.waveTime / FPS).toFixed(0)} s in, boss ${pct(s.boss)}, wall ${pct(s.wall)}`);
      if (s.result !== null) throw new Error(`${shot.name}: the battle ended before its shot (${s.result})`);
    }
    let left = shot.play.n;
    let after = shot.play.untilWin;
    while (left > 0) {
      const n = Math.min(30, left);
      const got = await page.evaluate(([k, p]) => window.__trailer.frames(k, p), [n, shot.play]);
      for (const url of got.frames) {
        writeFileSync(join(dir, `${String(at++).padStart(5, '0')}.jpg`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
      }
      left -= n;
      // a shot that ends on the win stops `untilWin` frames after it
      if (after !== undefined && got.result !== null) {
        if (got.result !== 'won') throw new Error(`${shot.name}: the battle was lost`);
        left = Math.min(left, after);
        after = undefined;
      }
    }
    if (after !== undefined) console.warn(`  ${shot.name}: no win inside the shot`);
    console.log(`ok     ${shot.name}  ${((Date.now() - t) / 1000).toFixed(0)} s, frames to ${at}`);
  }
  return at;
}

function encode(dir, frames, out) {
  const video = ['-framerate', String(FPS), '-i', join(dir, '%05d.jpg')];
  const end = END ? ['-loop', '1', '-framerate', String(FPS), '-t', String(END_HOLD), '-i', END] : [];
  const scale = 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p';
  const filter = END ? `[0:v]${scale}[a];[1:v]${scale}[b];[a][b]concat=n=2:v=1:a=0[v]` : `[0:v]${scale}[v]`;
  const enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-r', String(FPS)];
  const all = ['-y', '-loglevel', 'error', ...video, ...end, '-filter_complex', filter, '-map', '[v]', ...enc, '-an', '-movflags', '+faststart', out];
  execFileSync('ffmpeg', all, { stdio: 'inherit' });
  const secs = frames / FPS + (END ? END_HOLD : 0);
  console.log(`${GAMEPLAY ? 'gameplay' : 'trailer'}: ${out} (${secs.toFixed(1)} s)`);
}

async function main() {
  const dir = join(OUT, GAMEPLAY ? 'frames_gameplay' : 'frames');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const { vite, origin } = await startVite(ROOT, PORT);
  const flags = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: flags });
  let frames = 0;
  try {
    const first = await browser.newContext();
    await first.addInitScript({ content: `(${pageInit})(${JSON.stringify({ seed: SEED, t0: T0, save: null })});` });
    const blank = await first.newPage();
    await blank.goto(`${origin}/THIRD-PARTY-NOTICES.txt`);
    const save = await blank.evaluate(`(${storeSave})()`);
    await first.close();
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: LANG, timezoneId: 'UTC' });
    await context.addInitScript({ content: `(${pageInit})(${JSON.stringify({ seed: SEED, t0: T0, save })});` });
    await context.route('**/*', (route) => (route.request().url().startsWith(origin) ? route.continue() : route.fulfill({ status: 204, body: '' })));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(`${origin}/?lang=${LANG}&quality=high`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => window.__game && performance.getEntriesByName('first_frame').length > 0, null, { timeout: 120_000 });
    await page.evaluate(`(${trailerInit})()`);
    frames = await record(page, dir);
    if (errors.length) throw new Error(`page error: ${errors[0]}`);
  } finally {
    await browser.close();
    vite.kill();
  }
  encode(dir, frames, join(OUT, `${GAMEPLAY ? 'gameplay' : 'trailer'}_1920x1080_${LANG}.mp4`));
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
