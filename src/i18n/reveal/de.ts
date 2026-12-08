// The reward shows' words, in German. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Neuer Trank!',
    starChest: 'Sternentruhe',
    skip: 'Tippen zum Überspringen',
  },
};
