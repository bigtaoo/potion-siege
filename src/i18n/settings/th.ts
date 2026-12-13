// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'เปิดตัวบล็อกโฆษณาอยู่: รับรางวัลจากโฆษณาไม่ได้',
  tab: {
    elsewhere: 'เกมเปิดอยู่ในอีกแท็บหนึ่ง ความคืบหน้าจะบันทึกไว้ที่นั่น',
    playHere: 'เล่นที่นี่',
  },
  lang: { name: 'ไทย' },
  sound: { language: 'ภาษา', settings: 'ตั้งค่า', music: 'ดนตรี', sfx: 'เสียงเอฟเฟกต์', shake: 'ลดการสั่นของจอ', haptics: 'การสั่น', hints: 'คำแนะนำ', hintsEarly: 'เปิดเสมอใน {n} การต่อสู้แรก', on: 'เปิด', off: 'ปิด', privacy: 'ตัวเลือกความเป็นส่วนตัวโฆษณา', policy: 'นโยบายความเป็นส่วนตัว', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'ข้อกำหนด', imprint: 'ข้อมูลผู้ให้บริการ' },
  rotate: 'กรุณาหมุนโทรศัพท์เป็นแนวตั้ง',
  privacy: {
    title: 'สถิติการเล่น',
    ask: 'ขอเก็บสถิติการเล่นของคุณได้ไหม? เกมจะส่งข้อมูลแบบไม่ระบุตัวตน (เวฟที่ไปถึง ความยาวการต่อสู้ จำนวนการผสม) พร้อม ID แบบสุ่ม เพื่อปรับสมดุลเกม ไม่มีชื่อ ไม่มีโปรไฟล์โฆษณา เปลี่ยนได้ทุกเมื่อในการตั้งค่า',
    allow: 'อนุญาต',
    decline: 'ไม่ล่ะ ขอบคุณ',
    setting: 'แชร์สถิติ',
    id: 'ID ผู้เล่น: {id}',
    noId: 'ไม่มี ID ผู้เล่น: อุปกรณ์นี้ยังไม่ได้ส่งข้อมูลใด ๆ',
    idHelp: 'หากต้องการดูหรือลบข้อมูล ส่ง ID นี้ไปที่ support@gamestao.com',
    copy: 'คัดลอก',
    copied: 'คัดลอกแล้ว',
    copyFailed: 'คัดลอกไม่ได้',
  },
  update: {
    title: 'มีอัปเดตใหม่',
    body: 'เกมเวอร์ชันใหม่พร้อมแล้ว ดาวน์โหลดสักครู่ แล้วเกมจะเริ่มใหม่',
    version: 'เวอร์ชัน {v}',
    now: 'อัปเดต',
    later: 'ไว้ทีหลัง',
    downloading: 'กำลังดาวน์โหลด…',
    wait: 'เปิดแอปไว้ เกมจะเริ่มใหม่เองเมื่อดาวน์โหลดเสร็จ',
    percent: '{n}%',
    restarting: 'กำลังเริ่มใหม่…',
    failedTitle: 'ดาวน์โหลดไม่สำเร็จ',
    failed: 'ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง คุณยังเล่นเวอร์ชันเดิมต่อได้',
    retry: 'ลองอีกครั้ง',
    close: 'ปิด',
  },
};
