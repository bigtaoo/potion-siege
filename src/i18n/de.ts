import type { Table } from './en';
import { alchemy } from './alchemy/de';
import { home } from './home/de';
import { battle } from './battle/de';
import { onboarding } from './onboarding/de';
import { result } from './result/de';
import { daily } from './daily/de';
import { modes } from './modes/de';
import { collection } from './collection/de';
import { skills } from './skills/de';
import { settings } from './settings/de';
import { reveal } from './reveal/de';
import { story } from './story/de';
import { tempers } from './temper/de';
import { comfort } from './comfort/de';
import { sweep } from './sweep/de';
import { cards } from './cards/de';

// German.
export const de: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
