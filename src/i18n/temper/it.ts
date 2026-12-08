// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: "Impaziente: non vede l'ora del prossimo lancio",
    ice: 'Timido e calmo: sbatte piano le palpebre, a volte rabbrividisce',
    lightning: 'Iperattivo: scatta e non sta mai fermo',
    poison: 'Furbo: sguardi di sbieco e una risatina',
    wind: 'Leggero: fluttua qua e là e piroetta',
    arcane: 'Altezzoso: si libra sopra tutto',
    light: 'Fiero: petto in fuori e un occhiolino per te',
    metal: 'Pesante e saldo: un pestone e un cenno',
    vine: 'Pigro: ondeggia nella brezza e sbadiglia',
  },
};
