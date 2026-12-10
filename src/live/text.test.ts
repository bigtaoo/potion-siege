import { afterEach, describe, expect, it } from 'vitest';
import type { Locale } from '../i18n';
import { countdown } from '../sim/live/liveTime';
import { live as en, type LiveText } from './lang/en';
import { loadLiveText, lt, timeText, useLiveText } from './text';

const LOCALES: Locale[] = ['zh', 'de', 'fr', 'es', 'it', 'pt', 'pl', 'ru', 'ja', 'ko', 'vi', 'tr', 'th', 'id'];
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const KEYS = Object.keys(en) as (keyof LiveText)[];

afterEach(() => useLiveText(en));

describe('the live words', () => {
  it('fills the placeholders, leaves unknown ones and reads a countdown', () => {
    expect(lt('coins', { n: 12 })).toBe('12 coins');
    expect(lt('coins')).toBe('{n} coins');
    expect(timeText(countdown(2 * 86_400_000 + 3 * 3_600_000))).toBe('2d 3h');
    expect(timeText(countdown(3 * 3_600_000 + 5 * 60_000))).toBe('3h 5m');
    expect(timeText(countdown(5 * 60_000))).toBe('5m');
  });

  it('falls back to English for a language it does not have', async () => {
    await loadLiveText('xx' as Locale);
    expect(lt('start')).toBe('Start');
  });

  it.each(LOCALES)('%s has every key, with the same placeholders', async (locale) => {
    await loadLiveText(locale);
    let own = 0;
    for (const key of KEYS) {
      const mine = lt(key);
      expect(mine, `${locale}.${key}`).not.toBe('');
      expect(holes(mine), `${locale}.${key}`).toEqual(holes(en[key]));
      if (mine !== en[key]) own++;
    }
    expect(own, `${locale} is its own table`).toBeGreaterThan(KEYS.length / 2);
  });
});
