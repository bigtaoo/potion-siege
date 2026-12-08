import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in German.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'Durchlauf ×{n}',
    ad: '+1 Durchlauf',
    out: 'Heute keine Durchläufe mehr',
  },
};
