import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Korean.

export const cards: Widen<typeof en> = {
  cards: {
    short: '카드 부족',
    fill: '채우기 {n}',
    shards: '조각 {n}',
    rarity: { common: '일반', rare: '희귀', epic: '영웅', legendary: '전설' },
    chest: {
      pouch: '카드 주머니',
      wood: '나무 상자',
      silver: '은 상자',
      gold: '금 상자',
      chapter: '챕터 상자',
      starter: '시작 카드',
    },
    panel: '상자',
    size: '카드 {n}장',
    passDown: '해당 등급의 물약이 아직 없으면 그 확률은 아래 등급으로 넘어갑니다.',
    pityEpic: '{n}개 상자 안에 영웅 카드 확정',
    pityLegend: '{n}개 상자 안에 전설 카드 확정',
    overflow: '다음 두 레벨을 넘는 카드는 조각이 됩니다.',
    adChest: '광고 보고 은 상자',
    adWatch: '보기',
    gotShards: '조각 +{n}',
  },
};
