// The social chunk's words (lang/<locale>.ts), each language fetched with the chunk when it is
// opened, English underneath; and the generated player names the server hands out as word
// numbers ([adjective, noun, digits]), read in the player's language where it has its lists.

import { getLocale, type Locale } from '../i18n';
import { social as en, type SocialText } from './lang/en';

type Loader = () => Promise<SocialText>;

const MORE: Partial<Record<Locale, Loader>> = {
  zh: () => import('./lang/zh').then((m) => m.social),
  de: () => import('./lang/de').then((m) => m.social),
  fr: () => import('./lang/fr').then((m) => m.social),
  es: () => import('./lang/es').then((m) => m.social),
  it: () => import('./lang/it').then((m) => m.social),
  pt: () => import('./lang/pt').then((m) => m.social),
  pl: () => import('./lang/pl').then((m) => m.social),
  ru: () => import('./lang/ru').then((m) => m.social),
  ja: () => import('./lang/ja').then((m) => m.social),
  ko: () => import('./lang/ko').then((m) => m.social),
  vi: () => import('./lang/vi').then((m) => m.social),
  tr: () => import('./lang/tr').then((m) => m.social),
  th: () => import('./lang/th').then((m) => m.social),
  id: () => import('./lang/id').then((m) => m.social),
};

export type SocialKey = Exclude<keyof SocialText, 'adj' | 'noun'>;

let table: SocialText = en;

/** Fetches the player's language (English if it cannot); never throws. */
export async function loadSocialText(locale: Locale = getLocale()): Promise<void> {
  try {
    table = (await MORE[locale]?.()) ?? en;
  } catch {
    table = en;
  }
}

/** For the tests: the table in use. */
export const useSocialText = (t: SocialText): void => {
  table = t;
};

/** The words for `key`, with {name} placeholders filled in. */
export function st(key: SocialKey, params: Record<string, string | number> = {}): string {
  const v = table[key] ?? en[key];
  return v.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
}

/** A generated name, [adjective, noun, digits] as word numbers, in the language's own words when it
 *  has them; an unknown number reads as the first word (the lists only grow at the end). */
export function nameOf(name: readonly number[] | null | undefined): string {
  if (!name || name.length < 3) return '?';
  const own = !!(table.adj && table.noun);
  const adj = (own ? table.adj : en.adj) ?? en.adj;
  const noun = (own ? table.noun : en.noun) ?? en.noun;
  const [a = 0, n = 0, d = 0] = name;
  return (own ? table.nameFmt : en.nameFmt)
    .replace('{a}', adj[a] ?? adj[0] ?? '')
    .replace('{n}', noun[n] ?? noun[0] ?? '')
    .replace('{d}', String(d));
}
