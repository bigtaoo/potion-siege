// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/th';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'คริสตัล',
  stage: 'ด่าน {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'หอ ชั้น {n}',
  play: 'เล่น',
  potions: 'โพชั่น',
  workshop: 'เวิร์กช็อป',
  tabs: { potions: 'โพชั่น', workshop: 'เวิร์กช็อป', battle: 'ต่อสู้', codex: 'สารานุกรม', shop: 'ร้านค้า' },
  start: 'สู้เลย!',
  lineup: 'ทีมออกรบ',
  bench: 'ตัวสำรอง',
  lineupHint: 'แตะโพชั่นในทีมเพื่อสลับกับตัวสำรอง',
  lineupPick: 'แตะโพชั่นที่จะเอาออก',
  unlockAt: 'ผ่านด่าน {n} เพื่อปลดล็อก',
  unlockFloor: 'ไปถึงชั้น {n} ของหอคอยเพื่อปลดล็อก',
  rust: 'โจมตีแล้วเครื่องจักรขึ้นสนิม: แต่ละชั้นรับความเสียหายจากทุกอย่าง +{p}% สูงสุด {n} ชั้น',
  soon: 'เร็ว ๆ นี้',
  damageNow: 'ความเสียหาย +{p}%',
  heroDamage: 'ความเสียหาย +{p}% ต่อเลเวล ตอนนี้ +{n}%',
  heroNext: 'Lv {n}: ความเสียหาย +{p}%',
  level: 'Lv {n}',
  levelOf: 'Lv {n}/{max}',
  noCrystals: 'คริสตัลไม่พอ',
  paceHeld: 'อัปเกรดเพิ่มได้หลังการต่อสู้ครั้งถัดไป',
  baseCards: 'การ์ดสกิลเริ่มต้น',
  unlockSkill: 'ปลดล็อกการ์ด {name}',
  unlockRecipe: 'ปลดล็อกสูตร {name}',
  recipeNeeds: 'ต้องมี {with} ในทีมด้วย',
  perk: {
    fireBurnPlus: 'ลุกไหม้: ความเสียหาย +60%',
    arcaneMarkPlus: 'ตราเวท: ผล +50%',
    iceFreezePlus: 'การแช่แข็งทุกแบบนานขึ้น 50%',
    lightningStaticPlus: 'ไฟฟ้าสถิต: ความเสียหาย +50%',
    poisonRustPlus: 'สนิมแต่ละชั้น ผล +50%',
    windPushPlus: 'ผลักถอย +50% โกเลมหม้อไอน้ำ ปลิวไกลเท่าทหารดีบุก',
    ...potions.perk,
  },
  perkLate: { sharp: 'ความเสียหาย +{p}%', deep: 'โบนัส Lv 10 แรงขึ้น {p}%', keen: 'ความเสียหายเพิ่มอีก {p}%', aura: 'ยาทุกขวด ความเสียหาย +{p}%' },
  role: { arcane: 'เป้าเดียว', fire: 'วงกว้าง', ice: 'ทำให้ช้า', lightning: 'โซ่', poison: 'ความเสียหายต่อเนื่อง', wind: 'กระแทกถอย', ...potions.role },
  nextUnlock: 'เลเวล {n}: {what}',
  maxed: 'สูงสุด',
  shop: {
    wall: { name: 'กำแพงหนา', desc: 'พลังชีวิตกำแพง +{p}%' },
    startGold: { name: 'เงินติดกระเป๋า', desc: 'เริ่มด้วยทอง +{n}' },
    crystals: { name: 'ตะแกรงคริสตัล', desc: 'คริสตัล +{p}% ทุกการต่อสู้' },
    lab: { name: 'ห้องแล็บเล่นแร่', desc: 'ยาทุกขวด ดาเมจ +{p}%' },
    now: 'ตอนนี้: {text}',
    next: 'ถัดไป: {text}',
    none: 'ยังไม่มีโบนัส',
  },
};
