// The reward shows' words, in Russian. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Новое зелье!',
    starChest: 'Звёздный сундук',
    skip: 'Нажмите, чтобы пропустить',
  },
};
