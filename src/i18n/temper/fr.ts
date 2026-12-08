// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Impatient : il a hâte du prochain lancer',
    ice: 'Timide et calme : cligne lentement, frissonne parfois',
    lightning: 'Survolté : il tressaute et ne tient pas en place',
    poison: 'Sournois : regards en coin et ricanement',
    wind: 'Aérien : il flotte et tournoie',
    arcane: 'Suffisant : il plane au-dessus de tout',
    light: "Fier : torse bombé, un clin d'œil pour toi",
    metal: 'Lourd et stable : un pas lourd, un hochement',
    vine: 'Paresseux : il se balance au vent et bâille',
  },
};
