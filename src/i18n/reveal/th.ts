// The reward shows' words, in Thai. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'โพชั่นใหม่!',
    starChest: 'หีบดาว',
    skip: 'แตะเพื่อข้าม',
  },
};
