import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Japanese.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'カードが足りない',
    fill: '補充 {n}',
    shards: 'かけら {n}',
    rarity: { common: 'コモン', rare: 'レア', epic: 'エピック', legendary: 'レジェンド' },
    chest: {
      pouch: 'カード袋',
      wood: '木の宝箱',
      silver: '銀の宝箱',
      gold: '金の宝箱',
      chapter: '章の宝箱',
      starter: 'はじめのカード',
    },
    panel: '宝箱',
    size: 'カード {n} 枚',
    passDown: 'そのレアリティのポーションがまだない：確率は下のレアリティへ回ります。',
    pityEpic: '{n} 箱以内にエピック確定',
    pityLegend: '{n} 箱以内にレジェンド確定',
    overflow: '次の2レベル分を超えたカードはかけらになります。',
    adChest: '広告で銀の宝箱',
    adWatch: '見る',
    gotShards: 'かけら +{n}',
  },
};
