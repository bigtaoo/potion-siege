import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in French.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Pas assez de cartes',
    fill: 'Compléter {n}',
    shards: 'Éclats {n}',
    rarity: { common: 'Commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' },
    chest: {
      pouch: 'Bourse de cartes',
      wood: 'Coffre en bois',
      silver: 'Coffre en argent',
      gold: 'Coffre en or',
      chapter: 'Coffre de chapitre',
      starter: 'Cartes de départ',
    },
    panel: 'Coffres',
    size: '{n} cartes',
    passDown: 'Aucune potion de cette rareté : sa part passe à la rareté du dessous.',
    pityEpic: 'Carte épique en {n} coffres max',
    pityLegend: 'Carte légendaire en {n} coffres max',
    overflow: 'Les cartes au-delà des deux niveaux suivants deviennent des éclats.',
    adChest: 'Coffre en argent contre une pub',
    adWatch: 'Regarder',
    gotShards: '+{n} éclats',
  },
};
