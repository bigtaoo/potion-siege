// Every build writes source maps (`build.sourcemap: 'hidden'` in each vite.*.config.js: no
// sourceMappingURL comment in the chunks), and this plugin moves them out of the build folder into
// maps/<build id>/<target>/ right after they are written, so no zip, Cloudflare deploy or iOS
// bundle ever carries them. scripts/symbolicate.mjs reads them back: an `anomaly` event's `build`
// and `src` (index-abc.js:1:2345) name the folder and the map.
//
// maps/ is not in git. Keep the folder of every build that went to a portal: the portal zips are
// built on this machine (Windows, CRLF checkout), and CI's Linux build of the same commit can come
// out different, so CI's copy (artifacts maps-<build id>, -web and -ios-<bundle version>, from ci.yml
// and the iOS workflows) is only right for builds CI itself shipped (the web on p.gamestao.com,
// TestFlight and hot updates). A chunk's name carries its content hash: a map whose name matches
// the event's `src` file is the right map.
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { buildId } from './buildId.mjs';

export const MAPS_ROOT = 'maps';

/** A build id as a folder name (`1.0.0+abc1234-dirty` stays as it is; anything odd becomes _). */
export const buildFolder = (build) => build.replace(/[^\w.+-]/g, '_');

/**
 * The iOS build's target folder: ios-<bundle version> for a bundle the iOS workflows ship
 * (PS_BUNDLE_VERSION), so a TestFlight build and a hot update of one commit keep apart; `ios` else.
 */
export const iosTarget = (bundle = process.env.PS_BUNDLE_VERSION) => (bundle ? `ios-${buildFolder(bundle)}` : 'ios');

/** Where `target`'s maps of `build` live under `root`. */
export const mapsDir = (root, build, target) => join(root, MAPS_ROOT, buildFolder(build), target);

/**
 * Moves `files` (paths under `outDir`, e.g. assets/index-abc.js.map) to the same paths under
 * `dest`, which starts empty, and writes dest/build.json naming the build, target and entry chunk.
 * Returns how many moved.
 */
export function moveMaps(outDir, files, dest, info) {
  rmSync(dest, { recursive: true, force: true });
  let n = 0;
  for (const f of files) {
    const from = join(outDir, f);
    if (!existsSync(from)) continue;
    const to = join(dest, f);
    mkdirSync(dirname(to), { recursive: true });
    try {
      renameSync(from, to);
    } catch {
      // another drive: copy, then remove
      copyFileSync(from, to);
      rmSync(from);
    }
    n++;
  }
  mkdirSync(dest, { recursive: true });
  writeFileSync(join(dest, 'build.json'), `${JSON.stringify({ ...info, maps: n }, null, 2)}\n`);
  return n;
}

/** The entry chunk's file name in a Rollup bundle, '' without one. */
export const entryChunk = (bundle) => Object.values(bundle).find((c) => c.type === 'chunk' && c.isEntry)?.fileName ?? '';

/**
 * The plugin: after the bundle is written, every `*.map` in it goes to maps/<build>/<target>/.
 * The build fails when a chunk was written without its map (sourcemap left off in a config).
 */
export function keepMaps(target, build = buildId()) {
  let outDir = '';
  let root = '';
  let log = (_msg) => {};
  return {
    name: 'keep-source-maps',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      log = (msg) => config.logger.info(msg);
      outDir = resolve(config.root, config.build.outDir);
      if (config.build.sourcemap !== 'hidden') throw new Error(`keepMaps(${target}): set build.sourcemap to 'hidden' in this config`);
    },
    writeBundle(_options, bundle) {
      const maps = Object.keys(bundle).filter((f) => f.endsWith('.map'));
      const js = Object.keys(bundle).filter((f) => f.endsWith('.js'));
      const missing = js.filter((f) => !maps.includes(`${f}.map`));
      if (missing.length) this.error(`no source map for ${missing.join(', ')}`);
      const dest = mapsDir(root, build, target);
      const n = moveMaps(outDir, maps, dest, { build, target, entry: entryChunk(bundle) });
      log(`${n} source maps moved to ${dest}`);
    },
  };
}
