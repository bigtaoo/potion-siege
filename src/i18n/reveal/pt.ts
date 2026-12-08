// The reward shows' words, in Portuguese. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Nova poção!',
    starChest: 'Baú de estrelas',
    skip: 'Toque para pular',
  },
};
