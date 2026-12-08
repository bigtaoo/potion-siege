// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: 'ใจร้อน: รอขว้างครั้งต่อไปแทบไม่ไหว',
    ice: 'ขี้อายและสงบ: กะพริบตาช้าๆ สั่นเป็นบางครั้ง',
    lightning: 'อยู่ไม่สุข: กระตุกและไม่เคยนิ่ง',
    poison: 'เจ้าเล่ห์: ชำเลืองมองและหัวเราะคิกคัก',
    wind: 'เบาสบาย: ลอยไปมาและหมุนตัว',
    arcane: 'หยิ่งผยอง: ลอยอยู่เหนือทุกสิ่ง',
    light: 'ภาคภูมิ: ยืดอก ขยิบตาให้คุณ',
    metal: 'หนักแน่น: กระทืบเท้าและพยักหน้า',
    vine: 'ขี้เกียจ: โยกไปตามลมและหาว',
  },
};
