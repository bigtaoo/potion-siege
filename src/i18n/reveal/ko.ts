// The reward shows' words, in Korean. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: '새 포션!',
    starChest: '별 상자',
    skip: '탭하여 건너뛰기',
  },
};
