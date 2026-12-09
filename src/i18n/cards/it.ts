import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Italian.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Carte insufficienti',
    fill: 'Completa {n}',
    shards: 'Frammenti {n}',
    rarity: { common: 'Comune', rare: 'Rara', epic: 'Epica', legendary: 'Leggendaria' },
    chest: {
      pouch: 'Sacchetto di carte',
      wood: 'Forziere di legno',
      silver: 'Forziere d\'argento',
      gold: 'Forziere d\'oro',
      chapter: 'Forziere del capitolo',
      starter: 'Carte iniziali',
    },
    panel: 'Forzieri',
    size: '{n} carte',
    passDown: 'Nessuna pozione di questa rarità: la sua quota passa a quella sotto.',
    pityEpic: 'Carta epica entro {n} forzieri',
    pityLegend: 'Carta leggendaria entro {n} forzieri',
    overflow: 'Le carte oltre i prossimi due livelli diventano frammenti.',
    adChest: 'Forziere d\'argento con una pubblicità',
    adWatch: 'Guarda',
    gotShards: '+{n} frammenti',
  },
};
