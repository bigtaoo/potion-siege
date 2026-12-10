import { describe, expect, it } from 'vitest';
import { en } from './en';
import './cardsText';
import { LOCALES } from './index';

// Each language's table is spread together from parts, one folder per screen (home/, battle/…).
// Types already hold each part to English's keys; this checks the same at run time, and that the
// parts fit together: every folder has every language, and no two parts claim the same key.

const FILES = import.meta.glob<Record<string, object>>('./*/*.ts', { eager: true });

/** folder -> language -> the part's exported table. */
const PARTS = new Map<string, Map<string, object>>();
for (const [path, mod] of Object.entries(FILES)) {
  const [, folder, lang] = /^\.\/(\w+)\/(\w+)\.ts$/.exec(path) ?? [];
  if (!folder || lang.endsWith('test') || lang === 'index') continue;
  // army/ passes kinds2/'s on to ride in its chunk; kinds2/ is checked as its own folder
  const tables = Object.entries(mod).filter(([name]) => folder !== 'army' || name !== 'kinds2').map(([, table]) => table);
  expect(tables, path).toHaveLength(1);
  if (!PARTS.has(folder)) PARTS.set(folder, new Map());
  PARTS.get(folder)!.set(lang, tables[0]);
}

/** Every dotted key under `o`. */
function keys(o: object, prefix = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [prefix + k] : keys(v as object, `${prefix}${k}.`)));
}

describe('locale parts', () => {
  it('finds the part folders', () => {
    expect(PARTS.size).toBeGreaterThanOrEqual(10);
  });

  it.each([...PARTS.keys()])('%s has a file for every language and no other', (folder) => {
    expect([...PARTS.get(folder)!.keys()].sort()).toEqual([...LOCALES].sort());
  });

  it.each([...PARTS.keys()])("%s: every language has exactly English's keys", (folder) => {
    const parts = PARTS.get(folder)!;
    const source = keys(parts.get('en')!).sort();
    for (const lang of LOCALES) expect(keys(parts.get(lang)!).sort(), `${folder}/${lang}`).toEqual(source);
  });

  it("the screen parts share no key and add up to English's table", () => {
    // potions/ and alchemy/ sit inside other keys, army/ and kinds2/ are fetched later (i18n/army), runes/ by view/runes/text.ts; the rest
    // spread into the table's top level
    const apart = new Set(['potions', 'alchemy', 'army', 'kinds2', 'runes']);
    const spread = [...PARTS].filter(([folder]) => !apart.has(folder));
    const top = spread.flatMap(([, parts]) => Object.keys(parts.get('en')!));
    expect(top.length).toBe(new Set(top).size);
    expect([...top, 'alchemy'].sort()).toEqual(Object.keys(en).sort());
  });
});
