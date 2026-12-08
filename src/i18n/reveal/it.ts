// The reward shows' words, in Italian. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Nuova pozione!',
    starChest: 'Forziere stellare',
    skip: 'Tocca per saltare',
  },
};
