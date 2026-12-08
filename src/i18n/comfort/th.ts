import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Thai.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'การเล่นและการช่วยเหลือ',
    autoMerge: 'รวมอัตโนมัติ',
    autoMergeHow: 'ช่องเต็มจะรวมคู่ที่ต่ำสุดเอง',
    colorblind: 'สัญลักษณ์ตาบอดสี',
    bigText: 'ตัวอักษรใหญ่',
    keys: 'คีย์บอร์ด',
    key: {
      space: 'สเปซบาร์',
      summon: 'เรียก',
      upgrade: 'อัปเกรด',
      cast: 'ร่ายเวท: กลุ่ม · หน้าสุด · แกร่งสุด',
      pick: 'เลือกการ์ด',
      pause: 'หยุดชั่วคราว',
      close: 'ปิดหน้าต่าง',
      speed: 'ความเร็ว',
    },
  },
};
