import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Italian.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'Rapido ×{n}',
    ad: '+1 rapido',
    out: 'Niente più rapidi oggi',
  },
};
