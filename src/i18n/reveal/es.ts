// The reward shows' words, in Spanish. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: '¡Nueva poción!',
    starChest: 'Cofre de estrellas',
    skip: 'Toca para saltar',
  },
};
