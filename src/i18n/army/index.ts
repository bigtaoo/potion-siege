import { addPart, getLocale, onLocale, type Locale } from '../index';
import type { ArmyTable } from './en';

// Fetches the army's words (i18n/army/<lang>.ts) for English and the player's language, and again
// for each language the player switches to later. Loaded with the army (sim/army), before the
// first screen that names it.

type Loader = () => Promise<ArmyTable>;

const LOAD: Partial<Record<Locale, Loader>> = {
  en: () => import('./en').then((m) => m.army),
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
