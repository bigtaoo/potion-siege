import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFolder, entryChunk, iosTarget, keepMaps, mapsDir, moveMaps } from '../../scripts/sourceMaps.mjs';

// Source maps leave the build folder for maps/<build>/<target>/ (scripts/sourceMaps.mjs), so no
// portal zip carries them. The plugin's hooks are called by hand on a temporary folder.

const dirs: string[] = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'ps-maps-'));
  dirs.push(d);
  return d;
};
const put = (dir: string, file: string, text = 'x') => {
  mkdirSync(join(dir, file, '..'), { recursive: true });
  writeFileSync(join(dir, file), text);
};

afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

type Hook = (this: { error: (m: string) => never }, ...args: unknown[]) => void;
const hook = (plugin: object, name: string) => (plugin as Record<string, Hook>)[name];
const ctx = { error: (m: string): never => { throw new Error(m); } };

describe('folders', () => {
  it('keeps a build id as a folder name and replaces anything odd', () => {
    expect(buildFolder('1.0.0+abc1234-dirty')).toBe('1.0.0+abc1234-dirty');
    expect(buildFolder('1.0.0/x y')).toBe('1.0.0_x_y');
    expect(mapsDir('/r', '1.0.0+abc1234', 'playgama')).toBe(join('/r', 'maps', '1.0.0+abc1234', 'playgama'));
  });

  it('names the iOS target after the bundle version the iOS workflows ship', () => {
    expect(iosTarget('1.0.18')).toBe('ios-1.0.18');
    expect(iosTarget('')).toBe('ios');
    vi.stubEnv('PS_BUNDLE_VERSION', '1.0.19');
    expect(iosTarget()).toBe('ios-1.0.19');
    vi.unstubAllEnvs();
  });

  it('finds the entry chunk of a bundle', () => {
    expect(entryChunk({ a: { type: 'asset', fileName: 'a.png' }, b: { type: 'chunk', isEntry: false, fileName: 'b.js' } })).toBe('');
    expect(entryChunk({ b: { type: 'chunk', isEntry: true, fileName: 'assets/index-1.js' } })).toBe('assets/index-1.js');
  });
});

describe('moveMaps', () => {
  it('moves the maps under the same paths, empties the folder first and writes build.json', () => {
    const out = tmp();
    const dest = join(tmp(), 'maps', 'b', 'web');
    put(out, 'assets/index-1.js.map', '{}');
    put(out, 'assets/lazy-2.js.map', '{}');
    put(dest, 'assets/old.js.map', '{}');
    const files = ['assets/index-1.js.map', 'assets/lazy-2.js.map', 'assets/gone.js.map'];
    const n = moveMaps(out, files, dest, { build: 'b', target: 'web', entry: 'assets/index-1.js' });
    expect(n).toBe(2);
    expect(existsSync(join(out, 'assets/index-1.js.map'))).toBe(false);
    expect(existsSync(join(dest, 'assets/lazy-2.js.map'))).toBe(true);
    expect(existsSync(join(dest, 'assets/old.js.map'))).toBe(false);
    expect(JSON.parse(readFileSync(join(dest, 'build.json'), 'utf8'))).toEqual({ build: 'b', target: 'web', entry: 'assets/index-1.js', maps: 2 });
  });

  it('writes build.json with no maps at all', () => {
    const dest = join(tmp(), 'm');
    expect(moveMaps(tmp(), [], dest, { build: 'b' })).toBe(0);
    expect(JSON.parse(readFileSync(join(dest, 'build.json'), 'utf8')).maps).toBe(0);
  });
});

describe('keepMaps', () => {
  const config = (root: string, sourcemap: unknown) => ({ root, build: { outDir: 'dist', sourcemap }, logger: { info: vi.fn() } });

  it('is a build-only plugin that refuses a config without hidden maps', () => {
    const p = keepMaps('web', 'b');
    expect(p.apply).toBe('build');
    expect(() => hook(p, 'configResolved').call(ctx, config(tmp(), true))).toThrow(/sourcemap to 'hidden'/);
    expect(() => hook(p, 'configResolved').call(ctx, config(tmp(), false))).toThrow(/keepMaps\(web\)/);
  });

  it('moves every map out of the written build into maps/<build>/<target>/ and says so', () => {
    const root = tmp();
    const out = join(root, 'dist');
    put(out, 'assets/index-1.js', 'code');
    put(out, 'assets/index-1.js.map', '{}');
    const p = keepMaps('playgama', '1.0.0+abc1234');
    const c = config(root, 'hidden');
    hook(p, 'configResolved').call(ctx, c);
    const bundle = {
      'assets/index-1.js': { type: 'chunk', isEntry: true, fileName: 'assets/index-1.js' },
      'assets/index-1.js.map': { type: 'asset', fileName: 'assets/index-1.js.map' },
      'index.html': { type: 'asset', fileName: 'index.html' },
    };
    hook(p, 'writeBundle').call(ctx, {}, bundle);
    const dest = mapsDir(root, '1.0.0+abc1234', 'playgama');
    expect(existsSync(join(out, 'assets/index-1.js.map'))).toBe(false);
    expect(existsSync(join(out, 'assets/index-1.js'))).toBe(true);
    expect(existsSync(join(dest, 'assets/index-1.js.map'))).toBe(true);
    expect(JSON.parse(readFileSync(join(dest, 'build.json'), 'utf8')).entry).toBe('assets/index-1.js');
    expect(c.logger.info).toHaveBeenCalledWith(`1 source maps moved to ${dest}`);
  });

  it('fails a build that wrote a chunk without its map', () => {
    const p = keepMaps('ios', 'b');
    hook(p, 'configResolved').call(ctx, config(tmp(), 'hidden'));
    const bundle = { 'assets/a.js': { type: 'chunk', isEntry: true, fileName: 'assets/a.js' } };
    expect(() => hook(p, 'writeBundle').call(ctx, {}, bundle)).toThrow('no source map for assets/a.js');
  });
});
