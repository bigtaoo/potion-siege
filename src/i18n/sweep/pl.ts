import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Polish.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'Zgarnij ×{n}',
    ad: '+1 zgarnięcie',
    out: 'Na dziś koniec zgarnięć',
  },
};
