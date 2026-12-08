// The reward shows' words, in Turkish. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Yeni iksir!',
    starChest: 'Yıldız sandığı',
    skip: 'Geçmek için dokun',
  },
};
