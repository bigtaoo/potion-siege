// The army's words in Vietnamese. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Chuột chũi khoan',
    shield: 'Rùa khiên',
    mortar: 'Súng cối cà kheo',
    egg: 'Trứng đồng thau',
    mite: 'Mạt bánh răng',
    beacon: 'Đèn hiệu lên dây cót',
  },
  codex: {
    trait: {
      mole: 'Đào đất: ở dưới đất không trúng được từ 30% đến 75% quãng đường; bị làm chậm thì không đào được',
      shield: 'Khiên đinh tán: đỡ đòn trước; độc, cháy, sét và ánh sáng đi vòng qua',
      mortar: 'Bắn vào tường từ xa mỗi 4s; gió hất nó khỏi chân đế',
      egg: 'Vỡ ra thành 2 mạt bánh răng',
      mite: 'Nở từ trứng đồng thau: nhỏ và nhanh',
      beacon: 'Mỗi 8s lên dây cót cho quân gần đó và mỗi 10s gửi ra 2 lính',
    },
    tag: { mole: 'Đào đất', shield: 'Có khiên', mortar: 'Bắn phá', egg: 'Nở ra', mite: 'Bầy đàn' },
    counter: {
      mole: 'Chuột chũi bị làm chậm không đào được',
      shield: 'Độc, sét và ánh sáng đi vòng qua khiên',
      mortar: 'Gió hất nó khỏi chân đế',
      egg: 'Lửa quét sạch bầy mạt một lần',
    },
  },
  goal: {
    hold: 'Cầm cự',
    escort: 'Hộ tống',
    beacon: 'Phá đèn hiệu',
    holdDo: 'Cầm cự {time}',
    escortDo: 'Đưa xe tiếp tế tới tường',
    beaconDo: 'Phá đèn hiệu lên dây cót',
    cart: 'Xe tiếp tế',
    cartLost: 'Xe tiếp tế đã bị phá hủy',
  },
};
