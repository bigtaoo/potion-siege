import type { Widen } from '../en';
import type { cards as en } from './en';

// The potion cards, in Vietnamese.

export const cards: Widen<typeof en> = {
  cards: {
    short: 'Không đủ thẻ',
    fill: 'Bù {n}',
    shards: 'Mảnh {n}',
    rarity: { common: 'Thường', rare: 'Hiếm', epic: 'Sử thi', legendary: 'Huyền thoại' },
    chest: {
      pouch: 'Túi thẻ',
      wood: 'Rương gỗ',
      silver: 'Rương bạc',
      gold: 'Rương vàng',
      chapter: 'Rương chương',
      starter: 'Thẻ khởi đầu',
    },
    panel: 'Rương',
    size: '{n} thẻ',
    passDown: 'Chưa có bình độ hiếm này: phần của nó chuyển xuống bậc dưới.',
    pityEpic: 'Thẻ sử thi trong tối đa {n} rương',
    pityLegend: 'Thẻ huyền thoại trong tối đa {n} rương',
    overflow: 'Thẻ vượt quá hai cấp tiếp theo sẽ thành mảnh.',
    adChest: 'Rương bạc khi xem quảng cáo',
    adWatch: 'Xem',
    gotShards: '+{n} mảnh',
  },
};
