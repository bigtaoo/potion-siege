import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { transformSync } from 'esbuild';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { artifactOf, lookup, main, mapFor, mergeArtifacts, targetsOf } from '../../scripts/symbolicate.mjs';

// The command that turns an `anomaly` event's build and src back into a source line
// (scripts/symbolicate.mjs), on a maps/ folder laid out the way scripts/sourceMaps.mjs leaves it.

const BUILD = '1.0.0+abc1234';
const source = ['export function pour(bottle) {', '  return bottle.cork.pull();', '}', ''].join('\n');
const out = transformSync(source, { minify: true, sourcemap: 'external', sourcefile: '../../src/brew/pour.ts', format: 'esm' });
const col = out.code.indexOf('.cork') + 1;

let root = '';
let log: MockInstance<typeof console.log>;
let err: MockInstance<typeof console.error>;
const printed = () => log.mock.calls.map((c: unknown[]) => String(c[0])).join('\n');

const target = (name: string, chunk: string, withMap = true, buildDir = join(root, 'maps', BUILD)) => {
  const dir = join(buildDir, name);
  mkdirSync(join(dir, 'assets'), { recursive: true });
  writeFileSync(join(dir, 'build.json'), JSON.stringify({ build: BUILD, target: name, entry: `assets/${chunk}` }));
  if (withMap) writeFileSync(join(dir, 'assets', `${chunk}.map`), JSON.stringify({ ...JSON.parse(out.map), sourcesContent: [source] }));
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ps-sym-'));
  log = vi.spyOn(console, 'log').mockImplementation(() => {});
  err = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe('targetsOf and mapFor', () => {
  it('lists the target folders that have build.json, in name order', () => {
    target('web', 'index-W.js');
    target('playgama', 'index-P.js');
    mkdirSync(join(root, 'maps', BUILD, 'stray'));
    expect(targetsOf(join(root, 'maps', BUILD)).map((t) => t.name)).toEqual(['playgama', 'web']);
    expect(targetsOf(join(root, 'nowhere'))).toEqual([]);
  });

  it("finds a chunk's map by its path or its bare name, and the entry chunk's for no name", () => {
    target('web', 'index-W.js');
    const [t] = targetsOf(join(root, 'maps', BUILD));
    expect(mapFor(t, 'assets/index-W.js')).toBe(join(t.dir, 'assets', 'index-W.js.map'));
    expect(mapFor(t, 'index-W.js')).toBe(join(t.dir, 'assets', 'index-W.js.map'));
    expect(mapFor(t, '')).toBe(join(t.dir, 'assets', 'index-W.js.map'));
    expect(mapFor(t, 'other.js')).toBeNull();
    expect(mapFor({ ...t, info: {} }, '')).toBeNull();
  });

  it('refuses text that is no position', () => {
    expect(() => lookup([], 'hello')).toThrow(/not a position/);
  });
});

describe('main', () => {
  it("prints the source file, line and code for an anomaly's src", () => {
    target('playgama', 'index-P.js');
    target('web', 'index-W.js');
    expect(main([BUILD, `index-P.js:1:${col}`], { root })).toBe(0);
    expect(printed()).toContain(`index-P.js:1:${col}  [playgama]  →  src/brew/pour.ts:2:`);
    expect(printed()).toContain('return bottle.cork.pull();');
    expect(printed()).not.toContain('[web]');
  });

  it("reads a bare position against each target's entry chunk, or the one --target names", () => {
    target('playgama', 'index-P.js');
    target('web', 'index-W.js');
    expect(main([BUILD, `1:${col}`, '--target', 'web'], { root })).toBe(0);
    expect(printed()).toContain('[web]');
    expect(printed()).not.toContain('[playgama]');
  });

  it('fails on a chunk no map carries and on a spot the map leaves out', () => {
    target('web', 'index-W.js');
    const fetch = vi.fn(() => false);
    expect(main([BUILD, 'index-X.js:1:1'], { root, fetch })).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(printed()).toContain('another build?');
    expect(main([BUILD, 'index-W.js:9:1'], { root, fetch })).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(printed()).toContain('nothing mapped at this position');
  });

  it('asks CI for a build it has no folder for, and fails when that has nothing either', () => {
    const fetch = vi.fn((_build: string, dir: string) => {
      mkdirSync(dir, { recursive: true });
      return true;
    });
    expect(main([BUILD, '1:1'], { root, fetch })).toBe(1);
    expect(fetch).toHaveBeenCalledWith(BUILD, join(root, 'maps', BUILD));
    expect(err).toHaveBeenCalledWith(expect.stringContaining('no maps under'));
    expect(main(['9.9.9', '1:1'], { root, fetch: () => false })).toBe(1);
  });

  it("asks CI for the targets a local folder lacks when a chunk is in none of its maps", () => {
    target('playgama', 'index-P.js');
    const fetch = vi.fn((_build: string, dir: string) => {
      target('web', 'index-W.js', true, dir);
      return true;
    });
    expect(main([BUILD, `index-W.js:1:${col}`], { root, fetch })).toBe(0);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(printed()).toContain('[web]  →  src/brew/pour.ts:2:');
    expect(main([BUILD, `index-P.js:1:${col}`], { root, fetch })).toBe(0);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('takes --target only with a name after it', () => {
    target('web', 'index-W.js');
    expect(main([BUILD, `1:${col}`, '--target'], { root })).toBe(2);
    expect(main([BUILD, '--target', `1:${col}`], { root })).toBe(2);
    expect(main([BUILD, `1:${col}`, '--target', '--x'], { root })).toBe(2);
    expect(err).toHaveBeenCalledWith(expect.stringContaining('--target wants a target name'));
  });

  it('prints the usage without a build or a position', () => {
    expect(main([], { root })).toBe(2);
    expect(main([BUILD], { root })).toBe(2);
    expect(err).toHaveBeenCalledWith(expect.stringContaining('usage:'));
  });
});

describe('CI artifacts', () => {
  it("knows the build's own artifacts from another build's", () => {
    expect(artifactOf(`maps-${BUILD}`, BUILD)).toBe(true);
    expect(artifactOf(`maps-${BUILD}-web`, BUILD)).toBe(true);
    expect(artifactOf(`maps-${BUILD}-ios-1.0.18`, BUILD)).toBe(true);
    expect(artifactOf(`maps-${BUILD}-dirty`, BUILD)).toBe(false);
    expect(artifactOf(`maps-${BUILD}-webby`, BUILD)).toBe(false);
  });

  it("moves each artifact's targets in, never over one already there", () => {
    const from = join(root, 'dl');
    const buildDir = join(root, 'maps', BUILD);
    target('playgama', 'index-P.js');
    target('playgama', 'index-CI.js', true, join(from, `maps-${BUILD}`));
    target('cg', 'index-C.js', true, join(from, `maps-${BUILD}`));
    target('web', 'index-W.js', true, join(from, `maps-${BUILD}-web`));
    target('ios-1.0.18', 'index-I.js', true, join(from, `maps-${BUILD}-ios-1.0.18`));
    target('other', 'index-O.js', true, join(from, 'maps-9.9.9'));
    expect(mergeArtifacts(from, BUILD, buildDir).sort()).toEqual(['cg', 'ios-1.0.18', 'web']);
    expect(targetsOf(buildDir).map((t) => t.name)).toEqual(['cg', 'ios-1.0.18', 'playgama', 'web']);
    expect(targetsOf(buildDir).find((t) => t.name === 'playgama')?.info.entry).toBe('assets/index-P.js');
    expect(mergeArtifacts(join(root, 'none'), BUILD, buildDir)).toEqual([]);
  });
});
