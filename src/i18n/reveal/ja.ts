// The reward shows' words, in Japanese. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: '新しいポーション！',
    starChest: '星の宝箱',
    skip: 'タップでスキップ',
  },
};
