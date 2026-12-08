// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Impaciente: mal pode esperar o próximo arremesso',
    ice: 'Tímido e calmo: pisca devagar, às vezes treme de frio',
    lightning: 'Elétrico: se contorce e nunca fica parado',
    poison: 'Malandro: olhares de lado e uma risadinha',
    wind: 'Leve: flutua por aí e rodopia',
    arcane: 'Convencido: paira acima de tudo',
    light: 'Orgulhoso: peito estufado, uma piscadela pra você',
    metal: 'Pesado e firme: uma pisada e um aceno',
    vine: 'Preguiçoso: balança na brisa e boceja',
  },
};
