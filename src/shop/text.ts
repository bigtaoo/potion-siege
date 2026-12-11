// The shop chunk's words (lang/<locale>.ts), each language fetched with the chunk when it opens,
// English underneath, as the live chunk does (live/text.ts).

import { getLocale, type Locale } from '../i18n';
import { shop as en, type ShopText } from './lang/en';

type Loader = () => Promise<ShopText>;

const MORE: Partial<Record<Locale, Loader>> = {
  zh: () => import('./lang/zh').then((m) => m.shop),
  de: () => import('./lang/de').then((m) => m.shop),
  fr: () => import('./lang/fr').then((m) => m.shop),
  es: () => import('./lang/es').then((m) => m.shop),
  it: () => import('./lang/it').then((m) => m.shop),
  pt: () => import('./lang/pt').then((m) => m.shop),
  pl: () => import('./lang/pl').then((m) => m.shop),
  ru: () => import('./lang/ru').then((m) => m.shop),
  ja: () => import('./lang/ja').then((m) => m.shop),
  ko: () => import('./lang/ko').then((m) => m.shop),
  vi: () => import('./lang/vi').then((m) => m.shop),
  tr: () => import('./lang/tr').then((m) => m.shop),
  th: () => import('./lang/th').then((m) => m.shop),
  id: () => import('./lang/id').then((m) => m.shop),
};

export type ShopKey = keyof ShopText;

let table: ShopText = en;

/** Fetches the player's language (English if it cannot); never throws. */
export async function loadShopText(locale: Locale = getLocale()): Promise<void> {
  try {
    table = (await MORE[locale]?.()) ?? en;
  } catch {
    table = en;
  }
}

/** For the tests: the table in use. */
export const useShopText = (t: ShopText): void => {
  table = t;
};

/** The words for `key`, with {name} placeholders filled in. */
export function st(key: ShopKey, params: Record<string, string | number> = {}): string {
  const v = table[key] ?? en[key];
  return v.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
}
