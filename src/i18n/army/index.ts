import { addPart, getLocale, onLocale, type Locale } from '../index';
import type { ArmyTable } from './en';

// Fetches the army's words (i18n/army/<lang>.ts) for English and the player's language, and again
// for each language the player switches to later. Loaded with the army (sim/army), before the
// first screen that names it.

type Loader = () => Promise<ArmyTable>;

const LOAD: Partial<Record<Locale, Loader>> = {
  en: () => import('./en').then((m) => m.army),
  zh: () => import('./zh').then((m) => m.army),
  de: () => import('./de').then((m) => m.army),
  fr: () => import('./fr').then((m) => m.army),
  es: () => import('./es').then((m) => m.army),
  it: () => import('./it').then((m) => m.army),
  pt: () => import('./pt').then((m) => m.army),
  ru: () => import('./ru').then((m) => m.army),
  ja: () => import('./ja').then((m) => m.army),
  ko: () => import('./ko').then((m) => m.army),
  tr: () => import('./tr').then((m) => m.army),
  pl: () => import('./pl').then((m) => m.army),
  id: () => import('./id').then((m) => m.army),
  vi: () => import('./vi').then((m) => m.army),
  th: () => import('./th').then((m) => m.army),
};

async function fetchWords(locale: Locale): Promise<void> {
  const load = LOAD[locale];
  if (!load) return;
  try {
    addPart(locale, await load());
  } catch {
    // offline: the words fall back to English's
  }
}

let started: Promise<void> | null = null;

/** The army's words in English and the current language; a later switch fetches its own. */
export function loadArmyWords(): Promise<void> {
  started ??= (async () => {
    onLocale(fetchWords);
    await Promise.all([fetchWords('en'), fetchWords(getLocale())]);
  })();
  return started;
}
