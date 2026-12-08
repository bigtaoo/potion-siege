// The i18n glossary's tables for docs/i18n.md (`npm run gdd`): the game's own words (potions,
// reactions, chapters, buttons, tabs, the commander's casts) in all 15 languages, read from the
// locale tables themselves, so a renamed word shows up here at the next check.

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
import { table } from './markdown';

const TABLES: Record<Locale, unknown> = { en, zh, de, fr, es, it, pt, pl, ru, ja, ko, vi, tr, th, id };

/** The glossary's groups: a heading's block name and the text keys in it (a key ending in `.*` takes every key under it). */
export const GLOSSARY: Record<string, string[]> = {
  glossaryCore: ['summon', 'upgrade', 'crystals', 'tabs.*', 'castBomb', 'castFrost', 'castAcid'],
  glossaryPotions: ['hero.*', 'role.*'],
  glossaryReactions: ['codex.rx.*'],
  glossaryMeta: ['alchemy.rack.name', 'alchemy.talents.open', 'alchemy.rebrew.button', 'chapter.name.*'],
};

function at(o: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined), o);
}

/** `a.*` as every string key under `a` in the English table, other keys as they are. */
function expand(keys: string[]): string[] {
  return keys.flatMap((k) => {
    if (!k.endsWith('.*')) return [k];
    const base = k.slice(0, -2);
    const node = at(en, base);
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
