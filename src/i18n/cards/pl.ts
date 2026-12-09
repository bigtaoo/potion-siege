import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Polish.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Za mało kart',
    fill: 'Uzupełnij {n}',
    shards: 'Odłamki {n}',
    rarity: { common: 'Zwykła', rare: 'Rzadka', epic: 'Epicka', legendary: 'Legendarna' },
    chest: {
      pouch: 'Sakiewka kart',
      wood: 'Drewniana skrzynia',
      silver: 'Srebrna skrzynia',
      gold: 'Złota skrzynia',
      chapter: 'Skrzynia rozdziału',
      starter: 'Karty startowe',
    },
    panel: 'Skrzynie',
    size: 'Kart: {n}',
    passDown: 'Brak mikstury tej rzadkości: jej udział przechodzi niżej.',
    pityEpic: 'Epicka karta najpóźniej w {n} skrzyniach',
    pityLegend: 'Legendarna karta najpóźniej w {n} skrzyniach',
    overflow: 'Karty ponad dwa kolejne poziomy zamieniają się w odłamki.',
    adChest: 'Srebrna skrzynia za reklamę',
    adWatch: 'Obejrzyj',
    gotShards: '+{n} odłamków',
  },
};
