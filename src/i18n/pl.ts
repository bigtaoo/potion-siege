import type { Table } from './en';
import { alchemy } from './alchemy/pl';
import { home } from './home/pl';
import { battle } from './battle/pl';
import { onboarding } from './onboarding/pl';
import { result } from './result/pl';
import { daily } from './daily/pl';
import { modes } from './modes/pl';
import { collection } from './collection/pl';
import { skills } from './skills/pl';
import { settings } from './settings/pl';
import { reveal } from './reveal/pl';
import { story } from './story/pl';
import { tempers } from './temper/pl';
import { comfort } from './comfort/pl';
import { sweep } from './sweep/pl';
import { cards } from './cards/pl';

// Polish.
export const pl: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
