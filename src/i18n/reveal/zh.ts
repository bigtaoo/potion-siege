// The reward shows' words, in Chinese. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: '新药剂！',
    starChest: '星星宝箱',
    skip: '点击跳过',
  },
};
