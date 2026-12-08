// Turns a position in a built chunk back into a source line, from the maps a build kept
// (scripts/sourceMaps.mjs). Usage:
//
//   node scripts/symbolicate.mjs <build id> <position>... [--target playgama]
//
// <build id> is an event's `build` (1.0.0+abc1234); <position> an `anomaly` event's `src`
// (index-abc.js:1:2345), a stack frame's tail, or a bare 1:2345 (the target's entry chunk).
// The maps come from maps/<build id>/ on this machine; when that folder is missing, from CI's
// artifacts maps-<build id>[-web|-ios] through `gh run download`. Without --target every target the build
// has maps for is tried; a named file picks the one whose map carries that name.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildFolder, MAPS_ROOT } from './sourceMaps.mjs';
import { decodeMappings, originalPosition, parsePosition } from './sourceMapLookup.mjs';

/** Each target folder under maps/<build>/ with its build.json, in name order. */
export function targetsOf(buildDir) {
  if (!existsSync(buildDir)) return [];
  return readdirSync(buildDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(buildDir, d.name, 'build.json')))
    .map((d) => ({ name: d.name, dir: join(buildDir, d.name), info: JSON.parse(readFileSync(join(buildDir, d.name, 'build.json'), 'utf8')) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The map file in a target folder for chunk `file` ('' = the entry chunk), or null. */
export function mapFor(target, file) {
  const chunk = file || target.info.entry;
  if (!chunk) return null;
  const candidates = [join(target.dir, `${chunk}.map`), join(target.dir, 'assets', `${chunk.split('/').pop()}.map`)];
  return candidates.find((p) => existsSync(p)) ?? null;
}

const maps = new Map();
const loadMap = (path) => {
  if (!maps.has(path)) {
    const map = JSON.parse(readFileSync(path, 'utf8'));
    maps.set(path, { map, decoded: decodeMappings(map.mappings) });
  }
  return maps.get(path);
};

/** Each target's answer for one position: { target, map, at } with `at` null where the map has nothing. */
export function lookup(targets, text) {
  const pos = parsePosition(text);
  if (!pos) throw new Error(`not a position: ${text} (want index-abc.js:1:2345 or 1:2345)`);
  const out = [];
  for (const t of targets) {
    const path = mapFor(t, pos.file);
    if (!path) continue;
    const { map, decoded } = loadMap(path);
    out.push({ target: t.name, map: path, at: originalPosition(map, pos.line, pos.col, decoded) });
  }
  return out;
}

/**
 * CI's artifacts for `build`, fetched into `buildDir` (each holds target folders): maps-<build>
 * from `check` (the portal builds), maps-<build>-web from the Cloudflare deploy, maps-<build>-ios
 * from the iOS release and hot-update workflows. True when any of them came.
 */
function download(build, buildDir) {
  let got = 0;
  const why = [];
  for (const name of [`maps-${build}`, `maps-${build}-web`, `maps-${build}-ios`]) {
    try {
      execFileSync('gh', ['run', 'download', '--name', name, '--dir', buildDir], { stdio: ['ignore', 'ignore', 'pipe'] });
      got++;
    } catch (e) {
      why.push(`${name}: ${String(e.stderr ?? e.message).trim()}`);
    }
  }
  if (!got) console.error(`no maps/${buildFolder(build)} here and no CI artifact for it:
  ${why.join('\n  ')}`);
  return got > 0;
}

/**
 * The command: prints each position's source line, returns the exit code (1 when one was not
 * found, 2 on bad arguments). `root` holds maps/; `fetch` gets CI's copy when the folder is missing.
 */
export function main(argv, { root = '.', fetch = download } = {}) {
  const args = [...argv];
  const t = args.indexOf('--target');
  const only = t >= 0 ? args.splice(t, 2)[1] : '';
  const [build, ...positions] = args;
  if (!build || !positions.length) {
    console.error('usage: node scripts/symbolicate.mjs <build id> <file:line:col | line:col>... [--target <name>]');
    return 2;
  }
  const buildDir = join(root, MAPS_ROOT, buildFolder(build));
  if (!existsSync(buildDir) && !fetch(build, buildDir)) return 1;
  const targets = targetsOf(buildDir).filter((x) => !only || x.name === only);
  if (!targets.length) {
    console.error(`no maps under ${buildDir}${only ? ` for target ${only}` : ''}`);
    return 1;
  }
  let missed = 0;
  for (const p of positions) {
    const hits = lookup(targets, p);
    if (!hits.length) {
      console.log(`${p}  →  no map in ${buildDir} carries this chunk (${targets.map((x) => x.name).join(', ')}): another build?`);
      missed++;
      continue;
    }
    for (const h of hits) {
      if (!h.at) {
        console.log(`${p}  [${h.target}]  →  nothing mapped at this position`);
        missed++;
        continue;
      }
      const name = h.at.name ? `  (${h.at.name})` : '';
      console.log(`${p}  [${h.target}]  →  ${h.at.source}:${h.at.line}:${h.at.col}${name}`);
      if (h.at.code !== null) console.log(`    ${h.at.code.trim()}`);
    }
  }
  return missed ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
