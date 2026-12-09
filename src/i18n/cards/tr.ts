import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Turkish.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Kart yetersiz',
    fill: 'Tamamla {n}',
    shards: 'Parça {n}',
    rarity: { common: 'Sıradan', rare: 'Nadir', epic: 'Destansı', legendary: 'Efsanevi' },
    chest: {
      pouch: 'Kart kesesi',
      wood: 'Tahta sandık',
      silver: 'Gümüş sandık',
      gold: 'Altın sandık',
      chapter: 'Bölüm sandığı',
      starter: 'Başlangıç kartları',
    },
    panel: 'Sandıklar',
    size: '{n} kart',
    passDown: 'Bu nadirlikte iksir henüz yok: payı bir alttakine geçer.',
    pityEpic: 'En geç {n} sandıkta destansı kart',
    pityLegend: 'En geç {n} sandıkta efsanevi kart',
    overflow: 'Sonraki iki seviyeyi aşan kartlar parçaya dönüşür.',
    adChest: 'Reklamla gümüş sandık',
    adWatch: 'İzle',
    gotShards: '+{n} parça',
  },
};
