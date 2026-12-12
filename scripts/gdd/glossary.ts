// The i18n glossary's tables for docs/i18n.md (`npm run gdd`): the game's own words (potions,
// reactions, chapters, buttons, tabs, the commander's casts) in all 15 languages, read from the
// locale tables themselves, so a renamed word shows up here at the next check. S18's six potions
// (tide to charm) and their reactions live in the lazy kinds2 part (src/i18n/kinds2/), read here
// under `kinds2.`.

import { de } from '../../src/i18n/de';
import { en } from '../../src/i18n/en';
import { es } from '../../src/i18n/es';
import { fr } from '../../src/i18n/fr';
import { id } from '../../src/i18n/id';
import { LOCALES, type Locale } from '../../src/i18n/index';
import { it } from '../../src/i18n/it';
import { ja } from '../../src/i18n/ja';
import { ko } from '../../src/i18n/ko';
import { pl } from '../../src/i18n/pl';
import { pt } from '../../src/i18n/pt';
import { ru } from '../../src/i18n/ru';
import { th } from '../../src/i18n/th';
import { tr } from '../../src/i18n/tr';
import { vi } from '../../src/i18n/vi';
import { zh } from '../../src/i18n/zh';
import { kinds2 as k2de } from '../../src/i18n/kinds2/de';
import { kinds2 as k2en } from '../../src/i18n/kinds2/en';
import { kinds2 as k2es } from '../../src/i18n/kinds2/es';
import { kinds2 as k2fr } from '../../src/i18n/kinds2/fr';
import { kinds2 as k2id } from '../../src/i18n/kinds2/id';
import { kinds2 as k2it } from '../../src/i18n/kinds2/it';
import { kinds2 as k2ja } from '../../src/i18n/kinds2/ja';
import { kinds2 as k2ko } from '../../src/i18n/kinds2/ko';
import { kinds2 as k2pl } from '../../src/i18n/kinds2/pl';
import { kinds2 as k2pt } from '../../src/i18n/kinds2/pt';
import { kinds2 as k2ru } from '../../src/i18n/kinds2/ru';
import { kinds2 as k2th } from '../../src/i18n/kinds2/th';
import { kinds2 as k2tr } from '../../src/i18n/kinds2/tr';
import { kinds2 as k2vi } from '../../src/i18n/kinds2/vi';
import { kinds2 as k2zh } from '../../src/i18n/kinds2/zh';
import { table } from './markdown';

const MAIN: Record<Locale, object> = { en, zh, de, fr, es, it, pt, pl, ru, ja, ko, vi, tr, th, id };
const KINDS2: Record<Locale, object> = {
  en: k2en, zh: k2zh, de: k2de, fr: k2fr, es: k2es, it: k2it, pt: k2pt, pl: k2pl, ru: k2ru, ja: k2ja, ko: k2ko, vi: k2vi, tr: k2tr, th: k2th, id: k2id,
};
/** Each language's main table with its kinds2 part under `kinds2`. */
const TABLES = Object.fromEntries(LOCALES.map((l) => [l, { ...MAIN[l], kinds2: KINDS2[l] }])) as Record<Locale, unknown>;

/** The glossary's groups: a heading's block name and the text keys in it (a key ending in `.*` takes every key under it). */
export const GLOSSARY: Record<string, string[]> = {
  glossaryCore: ['summon', 'upgrade', 'crystals', 'tabs.*', 'castBomb', 'castFrost', 'castAcid'],
  glossaryPotions: ['hero.*', 'kinds2.hero.*', 'role.*', 'kinds2.role.*'],
  glossaryReactions: ['codex.rx.*', 'kinds2.codex.rx.*'],
  glossaryMeta: ['alchemy.rack.name', 'alchemy.talents.open', 'alchemy.rebrew.button', 'chapter.name.*'],
};

function at(o: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined), o);
}

/** `a.*` as every key under `a` in the English table, other keys as they are. */
function expand(keys: string[]): string[] {
  return keys.flatMap((k) => {
    if (!k.endsWith('.*')) return [k];
    const base = k.slice(0, -2);
    const node = at(TABLES.en, base);
    if (!node || typeof node !== 'object') throw new Error(`glossary: no group ${base} in en`);
    return Object.keys(node).map((n) => `${base}.${n}`);
  });
}

/** Every glossary block, by name. */
export function glossaryBlocks(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, keys] of Object.entries(GLOSSARY)) {
    const rows = expand(keys).map((key) => {
      const words = LOCALES.map((l) => {
        const v = at(TABLES[l], key);
        if (typeof v !== 'string') throw new Error(`glossary: ${l} has no text at ${key}`);
        return v;
      });
      return [`\`${key}\``, ...words];
    });
    out[name] = table(['键', ...LOCALES], rows);
  }
  return out;
}
