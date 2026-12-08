import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Thai.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'การ์ดไม่พอ',
    fill: 'เติม {n}',
    shards: 'เศษ {n}',
    rarity: { common: 'ธรรมดา', rare: 'หายาก', epic: 'มหากาพย์', legendary: 'ตำนาน' },
    chest: {
      pouch: 'ถุงการ์ด',
      wood: 'หีบไม้',
      silver: 'หีบเงิน',
      gold: 'หีบทอง',
      chapter: 'หีบประจำบท',
      starter: 'การ์ดเริ่มต้น',
    },
    panel: 'หีบ',
    size: 'การ์ด {n} ใบ',
    passDown: 'ยังไม่มียาระดับนี้: ส่วนแบ่งจะส่งต่อไปยังระดับที่ต่ำกว่า',
    pityEpic: 'ได้การ์ดมหากาพย์ภายใน {n} หีบ',
    pityLegend: 'ได้การ์ดตำนานภายใน {n} หีบ',
    overflow: 'การ์ดที่เกินสองเลเวลถัดไปจะกลายเป็นเศษ',
    adChest: 'หีบเงินจากโฆษณา',
    adWatch: 'ดู',
    gotShards: 'เศษ +{n}',
  },
};
