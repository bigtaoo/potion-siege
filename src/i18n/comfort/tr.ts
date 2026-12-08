import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Turkish.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'Oyun ve erişim',
    autoMerge: 'Otomatik birleştir',
    autoMergeHow: 'Dolu ızgarada en düşük çift birleşir',
    colorblind: 'Renk körü işaretleri',
    bigText: 'Büyük yazı',
    keys: 'Klavye',
    key: {
      space: 'Boşluk',
      summon: 'Çağır',
      upgrade: 'Geliştir',
      cast: 'Büyü: kalabalık · ön · en güçlü',
      pick: 'Kart seç',
      pause: 'Duraklat',
      close: 'Paneli kapat',
      speed: 'Hız',
    },
  },
};
