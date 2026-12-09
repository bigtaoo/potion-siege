import type { Table } from './en';
import { alchemy } from './alchemy/it';
import { home } from './home/it';
import { battle } from './battle/it';
import { onboarding } from './onboarding/it';
import { result } from './result/it';
import { daily } from './daily/it';
import { modes } from './modes/it';
import { collection } from './collection/it';
import { skills } from './skills/it';
import { settings } from './settings/it';
import { reveal } from './reveal/it';
import { story } from './story/it';
import { tempers } from './temper/it';
import { comfort } from './comfort/it';
import { sweep } from './sweep/it';
import { cards } from './cards/it';

// Italian.
export const it: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
