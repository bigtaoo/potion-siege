// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Niecierpliwy: nie może się doczekać kolejnego rzutu',
    ice: 'Nieśmiały i spokojny: mruga powoli, czasem drży',
    lightning: 'Nadpobudliwy: drga i nigdy nie usiedzi w miejscu',
    poison: 'Przebiegły: zerka z ukosa i chichocze',
    wind: 'Zwiewny: unosi się i wiruje',
    arcane: 'Zadufany: unosi się ponad wszystkim',
    light: 'Dumny: pierś do przodu i mrugnięcie do ciebie',
    metal: 'Ciężki i stały: tupnięcie i skinienie',
    vine: 'Leniwy: kołysze się na wietrze i ziewa',
  },
};
