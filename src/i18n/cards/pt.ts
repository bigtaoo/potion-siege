import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Portuguese.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Cartas insuficientes',
    fill: 'Completar {n}',
    shards: 'Fragmentos {n}',
    rarity: { common: 'Comum', rare: 'Rara', epic: 'Épica', legendary: 'Lendária' },
    chest: {
      pouch: 'Bolsa de cartas',
      wood: 'Baú de madeira',
      silver: 'Baú de prata',
      gold: 'Baú de ouro',
      chapter: 'Baú do capítulo',
      starter: 'Cartas iniciais',
    },
    panel: 'Baús',
    size: '{n} cartas',
    passDown: 'Ainda sem poção dessa raridade: a parte dela passa para a de baixo.',
    pityEpic: 'Carta épica em até {n} baús',
    pityLegend: 'Carta lendária em até {n} baús',
    overflow: 'Cartas além dos dois próximos níveis viram fragmentos.',
    adChest: 'Baú de prata por um anúncio',
    adWatch: 'Assistir',
    gotShards: '+{n} fragmentos',
  },
};
