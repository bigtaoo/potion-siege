import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Russian.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'Рейд ×{n}',
    ad: '+1 рейд',
    out: 'Рейды на сегодня закончились',
  },
};
