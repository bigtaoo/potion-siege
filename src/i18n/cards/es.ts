import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Spanish.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Faltan cartas',
    fill: 'Completar {n}',
    shards: 'Fragmentos {n}',
    rarity: { common: 'Común', rare: 'Rara', epic: 'Épica', legendary: 'Legendaria' },
    chest: {
      pouch: 'Bolsa de cartas',
      wood: 'Cofre de madera',
      silver: 'Cofre de plata',
      gold: 'Cofre de oro',
      chapter: 'Cofre de capítulo',
      starter: 'Cartas iniciales',
    },
    panel: 'Cofres',
    size: '{n} cartas',
    passDown: 'Aún no hay poción de esa rareza: su parte pasa a la de abajo.',
    pityEpic: 'Carta épica en {n} cofres como máximo',
    pityLegend: 'Carta legendaria en {n} cofres como máximo',
    overflow: 'Las cartas que pasan de los dos niveles siguientes se vuelven fragmentos.',
    adChest: 'Cofre de plata por un anuncio',
    adWatch: 'Ver',
    gotShards: '+{n} fragmentos',
  },
};
