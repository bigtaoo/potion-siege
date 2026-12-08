import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Thai.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: 'กวาด ×{n}',
    ad: 'กวาด +1',
    out: 'วันนี้กวาดครบแล้ว',
  },
};
