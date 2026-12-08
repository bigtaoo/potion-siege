import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in French.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'Balayage ×{n}',
    ad: '+1 balayage',
    out: "Plus de balayage aujourd'hui",
  },
};
