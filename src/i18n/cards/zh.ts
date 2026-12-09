import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Chinese.

export const cards: Widen<typeof en> = {
  cards: {
    short: '卡牌不足',
    fill: '补齐 {n}',
    shards: '碎片 {n}',
    rarity: { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' },
    chest: {
      pouch: '卡牌袋',
      wood: '木箱',
      silver: '银箱',
      gold: '金箱',
      chapter: '章节宝箱',
      starter: '初始卡牌',
    },
    panel: '宝箱',
    size: '{n} 张卡',
    passDown: '还没有该稀有度的药水：它的份额顺延给下一档。',
    pityEpic: '{n} 个宝箱内必出史诗卡',
    pityLegend: '{n} 个宝箱内必出传说卡',
    overflow: '超出后两级所需的卡会变成碎片。',
    adChest: '看广告领银箱',
    adWatch: '观看',
    gotShards: '+{n} 碎片',
  },
};
