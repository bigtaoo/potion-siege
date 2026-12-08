import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in German.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Zu wenig Karten',
    fill: 'Auffüllen {n}',
    shards: 'Splitter {n}',
    rarity: { common: 'Gewöhnlich', rare: 'Selten', epic: 'Episch', legendary: 'Legendär' },
    chest: {
      pouch: 'Kartenbeutel',
      wood: 'Holztruhe',
      silver: 'Silbertruhe',
      gold: 'Goldtruhe',
      chapter: 'Kapiteltruhe',
      starter: 'Startkarten',
    },
    panel: 'Truhen',
    size: '{n} Karten',
    passDown: 'Noch kein Trank dieser Seltenheit: sein Anteil geht an die nächstniedrigere.',
    pityEpic: 'Epische Karte in höchstens {n} Truhen',
    pityLegend: 'Legendäre Karte in höchstens {n} Truhen',
    overflow: 'Karten über die nächsten zwei Stufen hinaus werden zu Splittern.',
    adChest: 'Silbertruhe für Werbung',
    adWatch: 'Ansehen',
    gotShards: '+{n} Splitter',
  },
};
