// The army's words in Thai. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'ตุ่นสว่าน',
    shield: 'เต่าโล่',
    mortar: 'ปืนครกขาโถกเถก',
    egg: 'ไข่ทองเหลือง',
    mite: 'ไรเฟือง',
    beacon: 'ประภาคารไขลาน',
  },
  codex: {
    trait: {
      mole: 'ขุดดิน: อยู่ใต้ดินโจมตีไม่ได้ช่วง 30% ถึง 75% ของทาง; ถ้าถูกทำให้ช้าจะขุดไม่ได้',
      shield: 'โล่ตอกหมุด: รับการโจมตีก่อน; พิษ ไฟไหม้ สายฟ้า และแสง อ้อมผ่านไปได้',
      mortar: 'ยิงกำแพงจากระยะไกลทุก 4 วิ; ลมพัดมันตกจากแท่น',
      egg: 'แตกออกเป็นไรเฟือง 2 ตัว',
      mite: 'ฟักจากไข่ทองเหลือง: ตัวเล็กและเร็ว',
      beacon: 'ไขลานให้กองทัพใกล้ ๆ ทุก 8 วิ และส่งทหาร 2 นายทุก 10 วิ',
    },
    tag: { mole: 'ขุดดิน', shield: 'มีโล่', mortar: 'ยิงไกล', egg: 'ฟักไข่', mite: 'ฝูง' },
    counter: {
      egg: 'ไฟกวาดไรเฟืองหมดในทีเดียว',
    },
  },
  goal: {
    hold: 'ยืนหยัด',
    escort: 'คุ้มกัน',
    beacon: 'ทำลายประภาคาร',
    holdDo: 'ยืนหยัด {time}',
    escortDo: 'พาเกวียนเสบียงไปถึงกำแพง',
    beaconDo: 'ทำลายประภาคารไขลาน',
    cart: 'เกวียนเสบียง',
    cartLost: 'เกวียนเสบียงถูกทำลาย',
  },
};

// S18's potions' words ride in the same chunk.
export { kinds2 } from '../kinds2/th';
