import { describe, expect, it } from 'vitest';
import type { Locale } from '../../i18n';
import { runes as en, type RunesText } from '../../i18n/runes/en';
import { loadRuneText, rt } from './text';

const LOCALES: Locale[] = ['zh', 'de', 'fr', 'es', 'it', 'pt', 'pl', 'ru', 'ja', 'ko', 'vi', 'tr', 'th', 'id'];
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const KEYS = Object.keys(en) as (keyof RunesText)[];

describe('the rune words', () => {
  it('fills the placeholders and leaves unknown ones', () => {
    expect(rt('title', { name: 'Ember' })).toBe('Ember: runes');
    expect(rt('title')).toBe('{name}: runes');
  });

  it('falls back to English for a language it does not have', async () => {
    await loadRuneText('xx' as Locale);
    expect(rt('swift')).toBe('Swift');
  });

  it.each(LOCALES)('%s has every key, with the same placeholders', async (locale) => {
    await loadRuneText(locale);
    await loadRuneText(locale); // the one in hand: no second fetch
    let own = 0;
    for (const key of KEYS) {
      const mine = rt(key);
      expect(mine, `${locale}.${key}`).not.toBe('');
      expect(holes(mine), `${locale}.${key}`).toEqual(holes(en[key]));
      if (mine !== en[key]) own++;
    }
    expect(own, `${locale} is its own table`).toBeGreaterThan(KEYS.length / 2);
  });
});
