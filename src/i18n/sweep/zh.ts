import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Chinese.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: '扫荡 ×{n}',
    ad: '扫荡 +1',
    out: '今天的扫荡用完了',
  },
};
