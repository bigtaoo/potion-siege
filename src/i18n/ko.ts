import type { Table } from './en';
import { alchemy } from './alchemy/ko';
import { home } from './home/ko';
import { battle } from './battle/ko';
import { onboarding } from './onboarding/ko';
import { result } from './result/ko';
import { daily } from './daily/ko';
import { modes } from './modes/ko';
import { collection } from './collection/ko';
import { skills } from './skills/ko';
import { settings } from './settings/ko';
import { reveal } from './reveal/ko';
import { story } from './story/ko';
import { tempers } from './temper/ko';
import { comfort } from './comfort/ko';
import { sweep } from './sweep/ko';
import { cards } from './cards/ko';

// Korean.
export const ko: Table = { ...home, ...battle, ...onboarding, ...result, ...daily, ...modes, ...collection,
  ...skills, ...settings, ...story, ...reveal, ...tempers, ...comfort, ...sweep, ...cards, alchemy };
