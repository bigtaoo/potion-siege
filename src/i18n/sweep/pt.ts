import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Portuguese.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'Varrer ×{n}',
    ad: '+1 varrida',
    out: 'Sem varridas hoje',
  },
};
