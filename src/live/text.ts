// The live chunk's words (lang/<locale>.ts), each language fetched with the chunk when it opens,
// English underneath, as the social chunk does (social/text.ts).

import { getLocale, type Locale } from '../i18n';
import type { countdown } from '../sim/live/liveTime';
import { live as en, type LiveText } from './lang/en';

type Loader = () => Promise<LiveText>;

const MORE: Partial<Record<Locale, Loader>> = {
  zh: () => import('./lang/zh').then((m) => m.live),
  de: () => import('./lang/de').then((m) => m.live),
  fr: () => import('./lang/fr').then((m) => m.live),
  es: () => import('./lang/es').then((m) => m.live),
  it: () => import('./lang/it').then((m) => m.live),
  pt: () => import('./lang/pt').then((m) => m.live),
  pl: () => import('./lang/pl').then((m) => m.live),
  ru: () => import('./lang/ru').then((m) => m.live),
  ja: () => import('./lang/ja').then((m) => m.live),
  ko: () => import('./lang/ko').then((m) => m.live),
  vi: () => import('./lang/vi').then((m) => m.live),
  tr: () => import('./lang/tr').then((m) => m.live),
  th: () => import('./lang/th').then((m) => m.live),
  id: () => import('./lang/id').then((m) => m.live),
};

export type LiveKey = keyof LiveText;

let table: LiveText = en;

/** Fetches the player's language (English if it cannot); never throws. */
export async function loadLiveText(locale: Locale = getLocale()): Promise<void> {
  try {
    table = (await MORE[locale]?.()) ?? en;
  } catch {
    table = en;
  }
}

/** For the tests: the table in use. */
export const useLiveText = (t: LiveText): void => {
  table = t;
};

/** The words for `key`, with {name} placeholders filled in. */
export function lt(key: LiveKey, params: Record<string, string | number> = {}): string {
  const v = table[key] ?? en[key];
  return v.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`));
}

/** A countdown in the player's words: days and hours, hours and minutes, or minutes (§4). */
export function timeText(c: ReturnType<typeof countdown>): string {
  const { d = 0, h = 0, m = 0 } = c;
  if (c.d !== undefined) return lt('days', { d, h });
  if (c.h !== undefined) return lt('hours', { h, m });
  return lt('mins', { m });
}
