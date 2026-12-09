import type { Table } from './en';
import { alchemy } from './alchemy/pt';
import { home } from './home/pt';
import { battle } from './battle/pt';
import { onboarding } from './onboarding/pt';
import { result } from './result/pt';
import { daily } from './daily/pt';
import { modes } from './modes/pt';
import { collection } from './collection/pt';
import { skills } from './skills/pt';
import { settings } from './settings/pt';
import { reveal } from './reveal/pt';
import { story } from './story/pt';
import { tempers } from './temper/pt';
import { comfort } from './comfort/pt';
import { sweep } from './sweep/pt';
import { cards } from './cards/pt';

// Portuguese (Brazilian).
export const pt: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
