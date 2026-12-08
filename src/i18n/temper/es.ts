// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Impaciente: no puede esperar al próximo lanzamiento',
    ice: 'Tímido y tranquilo: parpadea despacio y a veces tirita',
    lightning: 'Inquieto: se sacude y nunca se está quieto',
    poison: 'Astuto: miradas de reojo y una risita',
    wind: 'Ligero: flota por ahí y da vueltas',
    arcane: 'Engreído: flota por encima de todo',
    light: 'Orgulloso: pecho fuera y un guiño para ti',
    metal: 'Pesado y firme: un pisotón y asiente',
    vine: 'Perezoso: se mece con la brisa y bosteza',
  },
};
