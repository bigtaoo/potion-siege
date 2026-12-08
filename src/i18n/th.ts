import type { Table } from './en';
import { alchemy } from './alchemy/th';
import { home } from './home/th';
import { battle } from './battle/th';
import { onboarding } from './onboarding/th';
import { result } from './result/th';
import { daily } from './daily/th';
import { modes } from './modes/th';
import { collection } from './collection/th';
import { skills } from './skills/th';
import { settings } from './settings/th';
import { reveal } from './reveal/th';
import { comfort } from './comfort/th';

// Thai.
export const th: Table = {
  ...home,
  ...battle,
  ...onboarding,
  ...result,
  ...daily,
  ...modes,
  ...collection,
  ...skills,
  ...settings,
  ...reveal,
  ...comfort,
  alchemy,
};
