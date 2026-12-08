// The reward shows' words, in French. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Nouvelle potion !',
    starChest: 'Coffre d’étoiles',
    skip: 'Touchez pour passer',
  },
};
