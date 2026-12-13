// `npm run gdd` writes the generated blocks of the docs (docs/design.md from balance.json and the
// sim's tables, docs/events.md from the collector's whitelist and routes, docs/style.md from the palette,
// docs/i18n.md from the locale tables);
// `npm run check:gdd` (part of `npm run check`) fails when a doc is not what they would write.
// Each doc keeps its blocks between `<!-- gdd:begin NAME -->` and `<!-- gdd:end NAME -->`; the
// prose around them is hand-written. GDD_WRITE=1 (scripts/vitest.gddWrite.config.js) writes.

import { describe, expect, it } from 'vitest';
import { designBlocks } from './gdd/design';
import { eventBlocks, eventGaps, listOf, whitelist } from './gdd/events';
import { env, readText, writeText } from './gdd/files';
import { glossaryBlocks } from './gdd/glossary';
import { cell, num, splice, table } from './gdd/markdown';
import { routeBlocks, routesOf } from './gdd/routes';
import { paletteTokens, styleBlocks } from './gdd/style';

const WRITE = env.GDD_WRITE === '1';

const DOCS: [string, () => Record<string, string>][] = [
  ['docs/design.md', designBlocks],
  ['docs/events.md', () => ({ ...eventBlocks('server/collector.mjs'), ...routeBlocks('server/collectorLimits.mjs', 'server/collector.mjs') })],
  ['docs/style.md', () => styleBlocks('src/view/kit/palette.ts')],
  ['docs/i18n.md', glossaryBlocks],
];

describe('generated docs', () => {
  for (const [path, blocks] of DOCS) {
    it(`${path} holds what npm run gdd writes`, () => {
      const doc = readText(path);
      const next = splice(doc, blocks());
      if (WRITE) {
        if (next !== doc) writeText(path, next);
        return;
      }
      expect(next === doc, `${path} is out of date: run npm run gdd`).toBe(true);
    });
  }
});

describe('gdd pieces', () => {
  it('splices a block and refuses markers without a generator', () => {
    const doc = 'a\n<!-- gdd:begin x -->\nold\n<!-- gdd:end x -->\nb\n';
    expect(splice(doc, { x: 'new' })).toBe('a\n<!-- gdd:begin x -->\nnew\n<!-- gdd:end x -->\nb\n');
    expect(() => splice(doc, {})).toThrow(/no generator/);
    expect(() => splice(doc, { x: '', y: '' })).toThrow(/no marker/);
    expect(() => splice(`${doc}<!-- gdd:end z -->\n`, { x: '' })).toThrow(/without their own begin: z/);
    expect(() => splice(`${doc}${doc}`, { x: '' })).toThrow(/begun more than once: x/);
  });

  it('prints cells: small numbers, empty values, line breaks', () => {
    expect([num(0.00002), num(0.1 + 0.2), num(0), num(1234.56789)]).toEqual(['0.00002', '0.3', '0', '1234.5679']);
    expect([cell(null), cell(undefined)]).toEqual(['—', '—']);
    expect(table(['a'], [['x|y\nz']])).toBe('| a |\n| --- |\n| x\\|y<br>z |');
  });

  it('reads the whitelist and finds names on one side only', () => {
    const src = "const EVENTS = new Set([\n  'run_start', 'zzz', // 'old_one' retired, see ]);\n  /* 'gone' */\n]);\nconst k = /^first_star\\d$/;";
    const names = whitelist(src);
    expect(names).toEqual(['first_star<n>', 'run_start', 'zzz']);
    expect(eventGaps(names).undescribed).toEqual(['zzz']);
    expect(listOf("const HOSTS = ['web', 'a[0]', // 'x' ]\n  'ios'];", 'HOSTS')).toEqual(['web', 'ios']);
  });

  it("reads rateOf's routes, each path with the method named last before it", () => {
    const src = [
      'export function rateOf(method, url) {',
      "  if (method === 'POST' && url === '/e') return 'events';",
      "  if ((method === 'POST' && (url === '/s' || url === '/s/get')) || (method === 'GET' && url?.startsWith('/s?'))) return 'saves';",
      '  return null;',
      '}',
    ].join('\n');
    expect(routesOf(src).map((r) => `${r.method} ${r.path} ${r.rate}`)).toEqual(['POST /e events', 'POST /s saves', 'POST /s/get saves', 'GET /s?… saves']);
    expect(() => routesOf('const x = 1;')).toThrow(/rateOf not found/);
  });

  it('reads palette tokens with their comments, nested groups included', () => {
    const src = [
      'export const P = {',
      '  line: 0x24140A,',
      '  /** The face.',
      '   *  Two lines. */',
      '  face: 0xffffff,',
      '  /** A dim overlay. */',
      '  alpha: 0.5,',
      '  ink: 0x1b1410,',
      '  shade: {',
      '    a: 0x111111,',
      '  },',
      '  edge: 0x222222,',
      '} as const;',
    ].join('\n');
    expect(paletteTokens(src)).toEqual([
      { group: 'P', name: 'line', hex: '#24140a', note: '' },
      { group: 'P', name: 'face', hex: '#ffffff', note: 'The face. Two lines.' },
      { group: 'P', name: 'ink', hex: '#1b1410', note: '' },
      { group: 'P.shade', name: 'a', hex: '#111111', note: '' },
      { group: 'P', name: 'edge', hex: '#222222', note: '' },
    ]);
  });
});
