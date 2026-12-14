import { afterEach, describe, expect, it } from 'vitest';
import type { Locale } from '../i18n';
import { shop as en, type ShopText } from './lang/en';
import { loadShopText, st, useShopText } from './text';

const LOCALES: Locale[] = ['zh', 'de', 'fr', 'es', 'it', 'pt', 'pl', 'ru', 'ja', 'ko', 'vi', 'tr', 'th', 'id'];
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const KEYS = Object.keys(en) as (keyof ShopText)[];

afterEach(() => useShopText(en));

describe('the shop words', () => {
  it('fills the placeholders and leaves unknown ones', () => {
    expect(st('starterLine', { c: 500, s: 20, badge: 'X' })).toBe('500 crystals, 20 shards and the “X” badge');
    expect(st('starterLine')).toBe('{c} crystals, {s} shards and the “{badge}” badge');
  });

  it('falls back to English for a language it does not have, and for a key a table lacks', async () => {
    await loadShopText('xx' as Locale);
    expect(st('head')).toBe('Crystal shop');
    useShopText({ ...en, head: undefined } as unknown as ShopText);
    expect(st('head')).toBe('Crystal shop');
  });

  it.each(LOCALES)('%s has every key, with the same placeholders', async (locale) => {
    await loadShopText(locale);
    let own = 0;
    for (const key of KEYS) {
      const mine = st(key);
      expect(mine, `${locale}.${key}`).not.toBe('');
      expect(holes(mine), `${locale}.${key}`).toEqual(holes(en[key]));
      if (mine !== en[key]) own++;
    }
    expect(own, `${locale} is its own table`).toBeGreaterThan(KEYS.length / 2);
  });
});
