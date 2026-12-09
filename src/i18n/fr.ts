import type { Table } from './en';
import { alchemy } from './alchemy/fr';
import { home } from './home/fr';
import { battle } from './battle/fr';
import { onboarding } from './onboarding/fr';
import { result } from './result/fr';
import { daily } from './daily/fr';
import { modes } from './modes/fr';
import { collection } from './collection/fr';
import { skills } from './skills/fr';
import { settings } from './settings/fr';
import { reveal } from './reveal/fr';
import { story } from './story/fr';
import { tempers } from './temper/fr';
import { comfort } from './comfort/fr';
import { sweep } from './sweep/fr';
import { cards } from './cards/fr';

// French.
export const fr: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
