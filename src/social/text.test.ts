import { afterEach, describe, expect, it } from 'vitest';
import type { Locale } from '../i18n';
import { social as en } from './lang/en';
import { loadSocialText, nameOf, st, useSocialText } from './text';

const LOCALES: Locale[] = ['zh', 'de', 'fr', 'es', 'it', 'pt', 'pl', 'ru', 'ja', 'ko', 'vi', 'tr', 'th', 'id'];
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => useSocialText(en));

describe('the social words', () => {
  it('fills the placeholders and leaves unknown ones', () => {
    expect(st('you', { name: 'Ann' })).toBe('You: Ann');
    expect(st('you')).toBe('You: {name}');
  });
  it('reads the generated names in English, or in Chinese with its own lists', async () => {
    expect(nameOf([0, 0, 7])).toBe('Brave Alembic 7');
    expect(nameOf([9999, 9999, 1])).toBe('Brave Alembic 1');
    expect(nameOf(null)).toBe('?');
    expect(nameOf([1, 2])).toBe('?');
    await loadSocialText('zh');
    expect(nameOf([0, 0, 7])).not.toContain('Brave');
    await loadSocialText('de');
    expect(nameOf([0, 0, 7])).toBe('Brave Alembic 7');
    await loadSocialText('en');
    expect(st('copy')).toBe('Copy');
  });
  it.each(LOCALES)('%s has every key, with the same placeholders', async (locale) => {
    await loadSocialText(locale);
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      if (key === 'adj' || key === 'noun') continue;
      const mine = st(key as Parameters<typeof st>[0]);
      expect(mine, `${locale}.${key}`).not.toBe('');
      expect(holes(mine), `${locale}.${key}`).toEqual(holes(en[key] as string));
    }
  });
});
