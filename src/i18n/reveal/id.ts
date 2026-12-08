// The reward shows' words, in Indonesian. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Ramuan baru!',
    starChest: 'Peti bintang',
    skip: 'Ketuk untuk lewati',
  },
};
