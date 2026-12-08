// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'Sabırsız: bir sonraki atışı bekleyemiyor',
    ice: 'Utangaç ve sakin: yavaşça göz kırpar, arada bir titrer',
    lightning: 'Hiperaktif: seğirir, hiç yerinde durmaz',
    poison: 'Sinsi: yan bakışlar ve kıs kıs gülme',
    wind: 'Hafif: süzülür ve döner',
    arcane: 'Kendini beğenmiş: her şeyin üstünde süzülür',
    light: 'Gururlu: göğsü kabarık, sana bir göz kırpar',
    metal: 'Ağır ve sağlam: bir tepinme, bir baş sallama',
    vine: 'Tembel: rüzgârda sallanır ve esner',
  },
};
