import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Russian.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Не хватает карт',
    fill: 'Дополнить {n}',
    shards: 'Осколки {n}',
    rarity: { common: 'Обычная', rare: 'Редкая', epic: 'Эпическая', legendary: 'Легендарная' },
    chest: {
      pouch: 'Мешочек карт',
      wood: 'Деревянный сундук',
      silver: 'Серебряный сундук',
      gold: 'Золотой сундук',
      chapter: 'Сундук главы',
      starter: 'Стартовые карты',
    },
    panel: 'Сундуки',
    size: 'Карт: {n}',
    passDown: 'Зелий этой редкости ещё нет: её доля переходит к редкости ниже.',
    pityEpic: 'Эпическая карта не позже чем через {n} сундуков',
    pityLegend: 'Легендарная карта не позже чем через {n} сундуков',
    overflow: 'Карты сверх двух следующих уровней становятся осколками.',
    adChest: 'Серебряный сундук за рекламу',
    adWatch: 'Смотреть',
    gotShards: '+{n} осколков',
  },
};
