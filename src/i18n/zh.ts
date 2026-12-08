import type { Table } from './en';
import { alchemy } from './alchemy/zh';
import { home } from './home/zh';
import { battle } from './battle/zh';
import { onboarding } from './onboarding/zh';
import { result } from './result/zh';
import { daily } from './daily/zh';
import { modes } from './modes/zh';
import { collection } from './collection/zh';
import { skills } from './skills/zh';
import { settings } from './settings/zh';
import { reveal } from './reveal/zh';
import { comfort } from './comfort/zh';

// Simplified Chinese.
export const zh: Table = {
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
