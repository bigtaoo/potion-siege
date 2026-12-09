// The source string table. Every other locale must match it key for key.
// It is cut by screen (home/, battle/, result/…), one file per language in each folder, so no
// language file nears the length limit; each language's <lang>.ts spreads its parts back into one
// table. potions/ holds the three later potions' words, spread into several parts.
import { alchemy } from './alchemy/en';
import { home } from './home/en';
import { battle } from './battle/en';
import { onboarding } from './onboarding/en';
import { result } from './result/en';
import { daily } from './daily/en';
import { modes } from './modes/en';
import { collection } from './collection/en';
import { skills } from './skills/en';
import { settings } from './settings/en';
import { reveal } from './reveal/en';
import { story } from './story/en';
import { tempers } from './temper/en';
import { comfort } from './comfort/en';
import { sweep } from './sweep/en';
import type { cards } from './cards/en';

const base = {
  ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection, ...skills, ...settings,
  ...story, ...reveal, ...tempers, ...comfort, ...sweep, alchemy,
};

/** The table; its cards part (the potion cards' words) joins it with the first screen that shows
 *  a card, chest or price (cardsText.ts), out of the main chunk. */
export const en = base as typeof base & typeof cards;

/** A part's or table's shape with every string widened: what a translation must fill. */
export type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Table = Widen<typeof en>;
