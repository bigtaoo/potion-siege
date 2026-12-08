import type { Table } from './en';
import { alchemy } from './alchemy/ru';
import { home } from './home/ru';
import { battle } from './battle/ru';
import { onboarding } from './onboarding/ru';
import { result } from './result/ru';
import { daily } from './daily/ru';
import { modes } from './modes/ru';
import { collection } from './collection/ru';
import { skills } from './skills/ru';
import { settings } from './settings/ru';
import { reveal } from './reveal/ru';
import { story } from './story/ru';
import { tempers } from './temper/ru';
import { comfort } from './comfort/ru';
import { sweep } from './sweep/ru';
import { cards } from './cards/ru';

// Russian.
export const ru: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
