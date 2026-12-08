import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Spanish.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'Barrido ×{n}',
    ad: '+1 barrido',
    out: 'No quedan barridos hoy',
  },
};
