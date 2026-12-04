// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Chiến thắng!',
  lost: 'Tường thành đã sụp đổ',
  stats: 'Đợt {wave}   Hạ {kills}   Thời gian {time}',
  revive: 'Hồi sinh: đầy tường thành',
  reward: '+{n}',
  earned: 'Nhận được',
  firstClear: 'Qua màn! Màn tiếp theo đã mở',
  unlockHero: 'Mở khóa {name}!',
  doubled: '×2',
  doublesLeft: 'Còn {n}/{total} lần hôm nay',
  mvp: 'MVP',
  tips: 'Cách để mạnh hơn',
  tip: {
    potions: { name: 'Lên cấp bình', desc: 'Mỗi cấp tăng thêm sát thương' },
    workshop: { name: 'Xưởng', desc: 'Tường dày hơn, nhiều vàng khởi đầu hơn' },
    stage: { name: 'Đổi màn', desc: 'Kiếm pha lê ở màn dễ hơn' },
    now: 'Làm trước',
  },
  continue: 'Tiếp tục',
  feedback: { ask: 'Bạn thấy Potion Siege vui chứ?', note: 'Có gì muốn nói với chúng tôi? (không bắt buộc)', send: 'Gửi', thanks: 'Cảm ơn bạn!', skip: 'Để sau' },
  nextStage: 'Màn tiếp',
  back: 'Về sảnh',
};
