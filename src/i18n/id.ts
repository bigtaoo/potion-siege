import type { Table } from './en';
import { alchemy } from './alchemy/id';
import { home } from './home/id';
import { battle } from './battle/id';
import { onboarding } from './onboarding/id';
import { result } from './result/id';
import { daily } from './daily/id';
import { modes } from './modes/id';
import { collection } from './collection/id';
import { skills } from './skills/id';
import { settings } from './settings/id';
import { reveal } from './reveal/id';
import { story } from './story/id';
import { tempers } from './temper/id';
import { comfort } from './comfort/id';
import { sweep } from './sweep/id';
import { cards } from './cards/id';

// Indonesian.
export const id: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
