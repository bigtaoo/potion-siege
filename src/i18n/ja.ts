import type { Table } from './en';
import { alchemy } from './alchemy/ja';
import { home } from './home/ja';
import { battle } from './battle/ja';
import { onboarding } from './onboarding/ja';
import { result } from './result/ja';
import { daily } from './daily/ja';
import { modes } from './modes/ja';
import { collection } from './collection/ja';
import { skills } from './skills/ja';
import { settings } from './settings/ja';
import { reveal } from './reveal/ja';
import { story } from './story/ja';
import { tempers } from './temper/ja';
import { comfort } from './comfort/ja';
import { sweep } from './sweep/ja';
import { cards } from './cards/ja';

// Japanese.
export const ja: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
