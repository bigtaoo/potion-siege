import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Indonesian.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Kartu kurang',
    fill: 'Lengkapi {n}',
    shards: 'Serpihan {n}',
    rarity: { common: 'Biasa', rare: 'Langka', epic: 'Epik', legendary: 'Legendaris' },
    chest: {
      pouch: 'Kantong kartu',
      wood: 'Peti kayu',
      silver: 'Peti perak',
      gold: 'Peti emas',
      chapter: 'Peti bab',
      starter: 'Kartu awal',
    },
    panel: 'Peti',
    size: '{n} kartu',
    passDown: 'Belum ada ramuan dengan kelangkaan ini: bagiannya pindah ke tingkat di bawahnya.',
    pityEpic: 'Kartu epik paling lambat {n} peti',
    pityLegend: 'Kartu legendaris paling lambat {n} peti',
    overflow: 'Kartu yang melebihi dua level berikutnya menjadi serpihan.',
    adChest: 'Peti perak lewat iklan',
    adWatch: 'Tonton',
    gotShards: '+{n} serpihan',
  },
};
