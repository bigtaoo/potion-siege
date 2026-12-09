import type { Table } from './en';
import { alchemy } from './alchemy/es';
import { home } from './home/es';
import { battle } from './battle/es';
import { onboarding } from './onboarding/es';
import { result } from './result/es';
import { daily } from './daily/es';
import { modes } from './modes/es';
import { collection } from './collection/es';
import { skills } from './skills/es';
import { settings } from './settings/es';
import { reveal } from './reveal/es';
import { story } from './story/es';
import { tempers } from './temper/es';
import { comfort } from './comfort/es';
import { sweep } from './sweep/es';
import { cards } from './cards/es';

// Spanish (neutral, informal "tú").
export const es: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
