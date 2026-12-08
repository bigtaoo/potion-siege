import type { Widen } from '../en';
import type { sweep as en } from './en';

// The battle tab's sweep button, in Korean.

export const sweep: Widen<typeof en> = {
  sweep: {
    go: '소탕 ×{n}',
    ad: '소탕 +1',
    out: '오늘의 소탕을 다 썼어요',
  },
};
