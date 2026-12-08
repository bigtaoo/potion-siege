import type { Table } from './en';
import { alchemy } from './alchemy/tr';
import { home } from './home/tr';
import { battle } from './battle/tr';
import { onboarding } from './onboarding/tr';
import { result } from './result/tr';
import { daily } from './daily/tr';
import { modes } from './modes/tr';
import { collection } from './collection/tr';
import { skills } from './skills/tr';
import { settings } from './settings/tr';
import { reveal } from './reveal/tr';
import { story } from './story/tr';
import { tempers } from './temper/tr';
import { comfort } from './comfort/tr';
import { sweep } from './sweep/tr';
import { cards } from './cards/tr';

// Turkish.
export const tr: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
