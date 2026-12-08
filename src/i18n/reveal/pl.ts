// The reward shows' words, in Polish. Key for key with reveal/en.ts.
import type { Widen } from '../en';
import type { reveal as en } from './en';

export const reveal: Widen<typeof en> = {
  reveal: {
    newPotion: 'Nowa mikstura!',
    starChest: 'Skrzynia gwiazd',
    skip: 'Dotknij, aby pominąć',
  },
};
