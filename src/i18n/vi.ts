import type { Table } from './en';
import { alchemy } from './alchemy/vi';
import { home } from './home/vi';
import { battle } from './battle/vi';
import { onboarding } from './onboarding/vi';
import { result } from './result/vi';
import { daily } from './daily/vi';
import { modes } from './modes/vi';
import { collection } from './collection/vi';
import { skills } from './skills/vi';
import { settings } from './settings/vi';
import { reveal } from './reveal/vi';
import { story } from './story/vi';
import { tempers } from './temper/vi';
import { comfort } from './comfort/vi';
import { sweep } from './sweep/vi';
import { cards } from './cards/vi';

// Vietnamese.
export const vi: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
