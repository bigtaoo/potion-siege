import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Japanese.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'スキップ ×{n}',
    ad: 'スキップ +1',
    out: '今日のスキップは終わりです',
  },
};
