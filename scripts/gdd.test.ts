// `npm run gdd` writes the generated blocks of the docs (docs/design.md from balance.json and the
// sim's tables, docs/events.md from the collector's whitelist, docs/style.md from the palette,
// docs/i18n.md from the locale tables);
// `npm run check:gdd` (part of `npm run check`) fails when a doc is not what they would write.
// Each doc keeps its blocks between `<!-- gdd:begin NAME -->` and `<!-- gdd:end NAME -->`; the
// prose around them is hand-written. GDD_WRITE=1 (scripts/vitest.gddWrite.config.js) writes.

import { describe, expect, it } from 'vitest';
import { designBlocks } from './gdd/design';
import { eventBlocks, eventGaps, whitelist } from './gdd/events';
import { env, readText, writeText } from './gdd/files';
import { glossaryBlocks } from './gdd/glossary';
import { splice } from './gdd/markdown';
import { paletteTokens, styleBlocks } from './gdd/style';

const WRITE = env.GDD_WRITE === '1';

const DOCS: [string, () => Record<string, string>][] = [
  ['docs/design.md', designBlocks],
  ['docs/events.md', () => eventBlocks('scripts/collector.mjs')],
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
  });

  it('reads the whitelist and finds names on one side only', () => {
    const names = whitelist("const EVENTS = new Set([\n  'run_start', 'zzz',\n]);\nconst k = /^first_star\\d$/;");
    expect(names).toEqual(['first_star<n>', 'run_start', 'zzz']);
    expect(eventGaps(names).undescribed).toEqual(['zzz']);
  });

  it('reads palette tokens with their comments', () => {
    const src = 'export const P = {\n  line: 0x24140A,\n  /** The face.\n   *  Two lines. */\n  face: 0xffffff,\n} as const;\n';
    expect(paletteTokens(src)).toEqual([
      { group: 'P', name: 'line', hex: '#24140a', note: '' },
      { group: 'P', name: 'face', hex: '#ffffff', note: 'The face. Two lines.' },
    ]);
  });
});
