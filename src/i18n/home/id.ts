// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/id';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Kristal',
  stage: 'Tahap {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Menara {n}',
  play: 'Main',
  potions: 'Ramuan',
  workshop: 'Bengkel',
  tabs: { potions: 'Ramuan', workshop: 'Bengkel', battle: 'Tempur', codex: 'Kodeks', shop: 'Toko' },
  start: 'Serbu!',
  lineup: 'Formasi',
  bench: 'Cadangan',
  lineupHint: 'Ketuk ramuan di formasi untuk menukarnya dengan cadangan',
  lineupPick: 'Sekarang ketuk ramuan yang mau dikeluarkan',
  unlockAt: 'Tamatkan tahap {n} untuk membuka',
  unlockFloor: 'Capai lantai {n} menara untuk membuka',
  rust: 'Serangan membuat mesin berkarat: tiap tumpukan +{p}% kerusakan diterima dari semua sumber, maks {n} tumpukan',
  soon: 'Segera hadir',
  damageNow: 'Kerusakan +{p}%',
  heroDamage: 'Kerusakan +{p}% per level, kini +{n}%',
  heroNext: 'Lv {n}: kerusakan +{p}%',
  level: 'Lv {n}',
  levelOf: 'Lv {n}/{max}',
  noCrystals: 'Kristal kurang',
  paceHeld: 'Peningkatan lagi setelah pertempuran berikutnya',
  baseCards: 'Kartu skill awal',
  unlockSkill: 'Membuka kartu {name}',
  unlockRecipe: 'Membuka resep {name}',
  recipeNeeds: 'Butuh {with} juga di formasi',
  perk: {
    fireBurnPlus: 'Bakar +60% kerusakan',
    arcaneMarkPlus: 'Tanda Arkana +50% efek',
    iceFreezePlus: 'Semua efek beku 50% lebih lama',
    lightningStaticPlus: 'Statis +50% kerusakan',
    poisonRustPlus: 'Tiap tumpukan karat +50% efek',
    windPushPlus: 'Daya dorong +50%, Golem Ketel terlempar sejauh Prajurit Timah',
    ...potions.perk,
  },
  perkLate: { sharp: 'Damage +{p}%', deep: 'Bonus Lv 10 +{p}% lebih kuat', keen: 'Damage +{p}% lagi', aura: 'Semua ramuan +{p}% damage' },
  role: { arcane: 'Satu target', fire: 'Area', ice: 'Memperlambat', lightning: 'Berantai', poison: 'Damage berkala', wind: 'Dorong mundur', ...potions.role },
  nextUnlock: 'Lv {n}: {what}',
  maxed: 'MAKS',
  shop: {
    wall: { name: 'Tembok Tebal', desc: 'HP tembok +{p}%' },
    startGold: { name: 'Uang Saku', desc: 'Mulai dengan +{n} emas' },
    crystals: { name: 'Ayakan Kristal', desc: 'Kristal +{p}% tiap pertempuran' },
    lab: { name: 'Lab Alkimia', desc: 'Semua ramuan +{p}% damage' },
    now: 'Kini: {text}',
    next: 'Berikut: {text}',
    none: 'belum ada bonus',
  },
};
