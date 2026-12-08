// Turns a position in a built chunk back into a source line, from the maps a build kept
// (scripts/sourceMaps.mjs). Usage:
//
//   node scripts/symbolicate.mjs <build id> <position>... [--target playgama]
//
// <build id> is an event's `build` (1.0.0+abc1234); <position> an `anomaly` event's `src`
// (index-abc.js:1:2345), a stack frame's tail, or a bare 1:2345 (the target's entry chunk).
// The maps come from maps/<build id>/ on this machine; CI's artifacts maps-<build id>, -web and
// -ios-<bundle version> (through `gh run download`) add the targets that folder lacks, when it is
// missing or has no map for a chunk asked about. Without --target every target the build has maps
// for is tried; a named file picks the one whose map carries that name.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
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

/** Whether CI artifact `name` holds maps of the build in folder `folder`: maps-<build>, its -web, or an -ios-<bundle>. */
export const artifactOf = (name, folder) =>
  name === `maps-${folder}` || name === `maps-${folder}-web` || name.startsWith(`maps-${folder}-ios-`);

/**
 * Moves each target folder of each of `build`'s artifacts under `fromDir` (one folder per artifact,
 * as `gh run download --pattern` lays them out) into `buildDir`, never over a target already there.
 * Returns the targets moved.
 */
export function mergeArtifacts(fromDir, build, buildDir) {
  const moved = [];
  if (!existsSync(fromDir)) return moved;
  for (const a of readdirSync(fromDir, { withFileTypes: true })) {
    if (!a.isDirectory() || !artifactOf(a.name, buildFolder(build))) continue;
    for (const t of targetsOf(join(fromDir, a.name))) {
      const to = join(buildDir, t.name);
      if (existsSync(to)) continue;
      mkdirSync(buildDir, { recursive: true });
      renameSync(t.dir, to);
      moved.push(t.name);
    }
  }
  return moved;
}

/**
 * CI's artifacts for `build` (maps-<build> from `check`, the portal builds; -web from the Cloudflare
 * deploy; -ios-<bundle> from each TestFlight build and hot update), each fetched into a folder of its
 * own beside `buildDir`, then the targets `buildDir` lacks moved in. True when any came.
 */
function download(build, buildDir) {
  const tmp = `${buildDir}.download`;
  rmSync(tmp, { recursive: true, force: true });
  try {
    execFileSync('gh', ['run', 'download', '--pattern', `maps-${buildFolder(build)}*`, '--dir', tmp], { stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (e) {
    console.error(`no CI artifact maps-${buildFolder(build)}*: ${String(e.stderr ?? e.message).trim()}`);
  }
  const moved = mergeArtifacts(tmp, build, buildDir);
  rmSync(tmp, { recursive: true, force: true });
  if (moved.length) console.log(`from CI: ${moved.join(', ')}`);
  return moved.length > 0;
}

const USAGE = 'usage: node scripts/symbolicate.mjs <build id> <file:line:col | line:col>... [--target <name>]';

/** Each position's answer from the maps under `buildDir`; `unknown` when a chunk had no map there. */
function answer(buildDir, only, positions) {
  const targets = targetsOf(buildDir).filter((x) => !only || x.name === only);
  if (!targets.length) return { lines: [], missed: 0, unknown: true, error: `no maps under ${buildDir}${only ? ` for target ${only}` : ''}` };
  const lines = [];
  let missed = 0;
  let unknown = false;
  for (const p of positions) {
    const hits = lookup(targets, p);
    if (!hits.length) {
      lines.push(`${p}  →  no map in ${buildDir} carries this chunk (${targets.map((x) => x.name).join(', ')}): another build?`);
      missed++;
      unknown = true;
      continue;
    }
    for (const h of hits) {
      if (!h.at) {
        lines.push(`${p}  [${h.target}]  →  nothing mapped at this position`);
        missed++;
        continue;
      }
      const name = h.at.name ? `  (${h.at.name})` : '';
      lines.push(`${p}  [${h.target}]  →  ${h.at.source}:${h.at.line}:${h.at.col}${name}`);
      if (h.at.code !== null) lines.push(`    ${h.at.code.trim()}`);
    }
  }
  return { lines, missed, unknown, error: '' };
}

/**
 * The command: prints each position's source line, returns the exit code (1 when one was not
 * found, 2 on bad arguments). `root` holds maps/; `fetch` adds CI's targets the folder lacks: at
 * once when there is no folder, else when a chunk was not in it (a local portal build of the same
 * commit leaves the web's and iOS's maps out).
 */
export function main(argv, { root = '.', fetch = download } = {}) {
  const args = [...argv];
  const t = args.indexOf('--target');
  let only = '';
  if (t >= 0) {
    only = args[t + 1] ?? '';
    if (!only || only.startsWith('--') || parsePosition(only)) {
      console.error(`--target wants a target name (playgama, web, ios-1.0.18, ...)\n${USAGE}`);
      return 2;
    }
    args.splice(t, 2);
  }
  const [build, ...positions] = args;
  if (!build || !positions.length) {
    console.error(USAGE);
    return 2;
  }
  const buildDir = join(root, MAPS_ROOT, buildFolder(build));
  const fetched = !existsSync(buildDir);
  if (fetched) fetch(build, buildDir);
  let res = answer(buildDir, only, positions);
  if (res.unknown && !fetched) {
    console.log(`not all of it in ${buildDir}: asking CI for the targets it lacks`);
    if (fetch(build, buildDir)) res = answer(buildDir, only, positions);
  }
  if (res.error) {
    console.error(res.error);
    return 1;
  }
  for (const l of res.lines) console.log(l);
  return res.missed ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
