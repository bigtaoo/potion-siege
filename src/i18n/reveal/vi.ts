// The reward shows' words, in Vietnamese. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Bình thuốc mới!',
    starChest: 'Rương sao',
    skip: 'Chạm để bỏ qua',
  },
};
