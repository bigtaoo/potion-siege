import { transformSync } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { cleanSource, decodeMappings, decodeVlq, originalPosition, parsePosition } from '../../scripts/sourceMapLookup.mjs';
import type { RawMap } from '../../scripts/sourceMapLookup.mjs';

// Reading a source map back (scripts/sourceMapLookup.mjs): the VLQ decoding by hand, and a
// round trip through a real minifier (esbuild, which Vite builds with) to check the positions.

describe('decodeVlq', () => {
  it('reads small, negative and multi-digit numbers', () => {
    expect(decodeVlq('AAAA')).toEqual([0, 0, 0, 0]);
    expect(decodeVlq('AAgBC')).toEqual([0, 0, 16, 1]);
    expect(decodeVlq('D')).toEqual([-1]);
    expect(decodeVlq('2HAAA')).toEqual([123, 0, 0, 0]);
    expect(decodeVlq('ggggB')).toEqual([2 ** 19]);
  });

  it('refuses a stray character and a number cut short', () => {
    expect(() => decodeVlq('A!')).toThrow(/not a base64 VLQ digit/);
    expect(() => decodeVlq('g')).toThrow(/runs past the end/);
  });
});

describe('decodeMappings', () => {
  it('makes every value absolute, across segments and lines', () => {
    const lines = decodeMappings('AAAA,EAAE;;ACAC,CAACA');
    expect(lines).toEqual([[[0, 0, 0, 0], [2, 0, 0, 2]], [], [[0, 1, 0, 3], [1, 1, 0, 4, 0]]]);
  });

  it('keeps one-number segments, which map nowhere', () => {
    expect(decodeMappings('A,CAAA')).toEqual([[[0], [1, 0, 0, 0]]]);
  });

  it('skips empty segments', () => {
    expect(decodeMappings('AAAA,,CAAC')).toEqual([[[0, 0, 0, 0], [1, 0, 0, 1]]]);
  });
});

describe('cleanSource', () => {
  it('reads a path from assets/ as a repository path', () => {
    expect(cleanSource('../../src/audio/engine.ts')).toBe('src/audio/engine.ts');
    expect(cleanSource('../node_modules/pixi.js/lib/app.mjs')).toBe('node_modules/pixi.js/lib/app.mjs');
  });

  it('joins a sourceRoot, folds dots and turns backslashes', () => {
    expect(cleanSource('./game\\wall.ts', 'D:/x/src')).toBe('src/game/wall.ts');
    expect(cleanSource('a.ts', 'lib/')).toBe('lib/a.ts');
  });

  it('leaves a path without src/ or node_modules/ as it is', () => {
    expect(cleanSource('virtual:pwa')).toBe('virtual:pwa');
  });
});

describe('parsePosition', () => {
  it("reads an anomaly event's src, a stack frame and a bare position", () => {
    expect(parsePosition('index-DxEFrbT0.js:412:10422')).toEqual({ file: 'index-DxEFrbT0.js', line: 412, col: 10422 });
    expect(parsePosition('http://localhost:4175/assets/index-a.js?v=1:3:4)')).toEqual({ file: 'index-a.js', line: 3, col: 4 });
    expect(parsePosition(' 1:2 ')).toEqual({ file: '', line: 1, col: 2 });
  });

  it('is null for anything else', () => {
    expect(parsePosition('index.js')).toBeNull();
    expect(parsePosition('index.js:1')).toBeNull();
  });
});

describe('originalPosition', () => {
  const source = [
    'export function boil(pot) {',
    '  const heat = pot.fire * 2;',
    '  if (heat > 9) throw new Error("too hot");',
    '  return heat;',
    '}',
    '',
  ].join('\r\n');
  const out = transformSync(source, { minify: true, sourcemap: 'external', sourcefile: '../../src/brew/pot.ts', format: 'esm' });
  const map = JSON.parse(out.map) as RawMap;
  map.sourcesContent = [source];
  const genLine = (needle: string) => out.code.split('\n').findIndex((l) => l.includes(needle)) + 1;
  const genCol = (needle: string) => out.code.split('\n')[genLine(needle) - 1].indexOf(needle) + 1;

  it('traces a throw in minified code back to its source line, with the line text', () => {
    const at = originalPosition(map, genLine('throw'), genCol('throw'));
    expect(at).toMatchObject({ source: 'src/brew/pot.ts', line: 3, code: '  if (heat > 9) throw new Error("too hot");' });
    expect(at?.col).toBe(17);
  });

  it('gives the same answer from a map decoded once', () => {
    const decoded = decodeMappings(map.mappings);
    expect(originalPosition(map, genLine('throw'), genCol('throw'), decoded)).toEqual(originalPosition(map, genLine('throw'), genCol('throw')));
  });

  it('is null past the last line and ahead of a line\'s first segment', () => {
    expect(originalPosition(map, 999, 1)).toBeNull();
    expect(originalPosition({ sources: ['a.ts'], mappings: 'EAAA' }, 1, 1)).toBeNull();
  });

  it('is null on a segment that maps nowhere, and names what a five-value segment names', () => {
    expect(originalPosition({ sources: ['a.ts'], mappings: 'A' }, 1, 1)).toBeNull();
    const named = originalPosition({ sources: ['src/a.ts'], names: ['boil'], mappings: 'AAAAA' }, 1, 5);
    expect(named).toEqual({ source: 'src/a.ts', line: 1, col: 1, name: 'boil', code: null });
  });

  it('answers ? for a source the map does not list', () => {
    expect(originalPosition({ sources: [], mappings: 'ACAA' }, 1, 1)?.source).toBe('?');
  });
});
