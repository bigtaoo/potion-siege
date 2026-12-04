// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'ชนะ!',
  lost: 'กำแพงพังแล้ว',
  stats: 'เวฟ {wave}   กำจัด {kills}   เวลา {time}',
  revive: 'ฟื้นคืนชีพ: กำแพงเต็ม',
  reward: '+{n}',
  earned: 'ได้รับ',
  firstClear: 'ผ่านด่านแล้ว! ด่านถัดไปเปิดแล้ว',
  unlockHero: 'ปลดล็อก {name} แล้ว!',
  doubled: '×2',
  doublesLeft: 'วันนี้เหลือ {n}/{total}',
  mvp: 'MVP',
  tips: 'วิธีทำให้แกร่งขึ้น',
  tip: {
    potions: { name: 'อัปเลเวลโพชั่น', desc: 'ทุกเลเวลเพิ่มความเสียหาย' },
    workshop: { name: 'เวิร์กช็อป', desc: 'กำแพงหนาขึ้น ทองเริ่มต้นมากขึ้น' },
    stage: { name: 'เปลี่ยนด่าน', desc: 'เก็บคริสตัลในด่านที่ง่ายกว่า' },
    now: 'ทำอันนี้ก่อน',
  },
  continue: 'ไปต่อ',
  feedback: { ask: 'สนุกกับเกมนี้ไหม?', note: 'มีอะไรอยากบอกเราไหม? (ไม่บังคับ)', send: 'ส่ง', thanks: 'ขอบคุณ!', skip: 'ไว้ทีหลัง' },
  nextStage: 'ด่านถัดไป',
  back: 'หน้าหลัก',
};
