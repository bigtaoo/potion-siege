import { addPart, getLocale, onLocale, type Locale } from '../index';
import type { ArmyTable } from './en';
import type { Kinds2Table } from '../kinds2/en';

// Fetches the army's words (i18n/army/<lang>.ts, which carries S18's potions' from i18n/kinds2) for
// English and the player's language, and again for each language the player switches to later.
// Loaded with the army (sim/army), before the first screen that names it.

type Loader = () => Promise<object>;
type Words = { [key: string]: string | Words };

/** `b`'s words laid over `a`'s, branch by branch (both have a codex). */
function merge(a: Words, b: Words): Words {
  const out: Words = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const o = out[k];
    out[k] = typeof v === 'object' && typeof o === 'object' ? merge(o, v) : v;
  }
  return out;
}

/** The army's and S18's potions' words as one part: the main chunk then reads a single table. */
const both = (m: { army: ArmyTable; kinds2: Kinds2Table }): object => merge(m.army as unknown as Words, m.kinds2 as unknown as Words);

const LOAD: Partial<Record<Locale, Loader>> = {
  en: () => import('./en').then(both),
  zh: () => import('./zh').then(both),
  de: () => import('./de').then(both),
  fr: () => import('./fr').then(both),
  es: () => import('./es').then(both),
  it: () => import('./it').then(both),
  pt: () => import('./pt').then(both),
  ru: () => import('./ru').then(both),
  ja: () => import('./ja').then(both),
  ko: () => import('./ko').then(both),
  tr: () => import('./tr').then(both),
  pl: () => import('./pl').then(both),
  id: () => import('./id').then(both),
  vi: () => import('./vi').then(both),
  th: () => import('./th').then(both),
};

/** `locale`'s army words, added to its table; English's stand in when offline. */
export async function fetchWords(locale: Locale): Promise<void> {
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
