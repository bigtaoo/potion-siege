import { describe, expect, it } from 'vitest';
import { loadLocale, setLocale, t, type Locale } from '../../i18n/index';

// The Yandex Games draft's text fields (store/<lang>/yandex/, ru and en): each file is pasted
// into the console as a whole, so each holds that field's limit there, and the texts use the
// game's own title and button names. A file's trailing newline is not part of the text.

const FILES = import.meta.glob('../../../store/*/yandex/*.txt', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** The console's limits, in characters: [least, most]. */
const LIMITS: Record<string, [number, number]> = {
  name: [1, 50],
  short_description: [1, 70],
  seo_description: [50, 160],
  description: [100, 1000],
  how_to_play: [100, 1000],
  keywords: [1, 100],
};

const LANGS: Locale[] = ['en', 'ru'];

function field(lang: string, name: string): string | null {
  const raw = FILES[`../../../store/${lang}/yandex/${name}.txt`];
  return raw === undefined ? null : raw.replace(/\r\n/g, '\n').trimEnd();
}

describe('Yandex listing text', () => {
  it('has the ru and en fields and no others', () => {
    const names = Object.keys(FILES).map((f) => f.replace('../../../store/', '').replace('.txt', '')).sort();
    expect(names).toEqual(LANGS.flatMap((l) => Object.keys(LIMITS).map((n) => `${l}/yandex/${n}`)).sort());
  });

  it.each(LANGS)('%s fits every field', (lang) => {
    for (const [name, [least, most]] of Object.entries(LIMITS)) {
      const text = field(lang, name)!;
      expect([name, text.length >= least && text.length <= most]).toEqual([name, true]);
    }
    expect(field(lang, 'keywords')).toBe(field(lang, 'keywords')!.toLowerCase());
    expect(field(lang, 'short_description')).not.toContain('\n');
  });

  it.each(LANGS)("%s uses the game's title and button names", async (lang) => {
    await loadLocale(lang);
    setLocale(lang);
    expect(field(lang, 'name')).toBe(t('title'));
    expect(field(lang, 'how_to_play')).toContain(t('summon'));
    expect(field(lang, 'how_to_play')).toContain(t('upgrade'));
    setLocale('en');
  });
});
