// The runes' words (i18n/runes/<lang>.ts): English with the rune panel's code, the player's
// language fetched before the panel or the drop show first opens (game/runeFlow.ts), and again
// after a switch of language. Out of the main chunk, like the social chunk's words.

import { getLocale, type Locale } from '../../i18n';
import { runes as en, type RunesText } from '../../i18n/runes/en';

type Loader = () => Promise<RunesText>;

const MORE: Partial<Record<Locale, Loader>> = {
  zh: () => import('../../i18n/runes/zh').then((m) => m.runes),
  de: () => import('../../i18n/runes/de').then((m) => m.runes),
  fr: () => import('../../i18n/runes/fr').then((m) => m.runes),
  es: () => import('../../i18n/runes/es').then((m) => m.runes),
  it: () => import('../../i18n/runes/it').then((m) => m.runes),
  pt: () => import('../../i18n/runes/pt').then((m) => m.runes),
  pl: () => import('../../i18n/runes/pl').then((m) => m.runes),
  ru: () => import('../../i18n/runes/ru').then((m) => m.runes),
  ja: () => import('../../i18n/runes/ja').then((m) => m.runes),
  ko: () => import('../../i18n/runes/ko').then((m) => m.runes),
  vi: () => import('../../i18n/runes/vi').then((m) => m.runes),
  tr: () => import('../../i18n/runes/tr').then((m) => m.runes),
  th: () => import('../../i18n/runes/th').then((m) => m.runes),
  id: () => import('../../i18n/runes/id').then((m) => m.runes),
};

let table: RunesText = en;
let held: Locale = 'en';

/** Fetches the player's language if it is not the one in hand (English if it cannot); never throws. */
export async function loadRuneText(locale: Locale = getLocale()): Promise<void> {
  if (locale === held) return;
  try {
    table = (await MORE[locale]?.()) ?? en;
  } catch {
    table = en;
  }
  held = locale;
}

export type RuneKey = keyof RunesText;

/** The words for `key`, with {name} placeholders filled in. */
export function rt(key: RuneKey, params: Record<string, string | number> = {}): string {
  return (table[key] ?? en[key]).replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
}
