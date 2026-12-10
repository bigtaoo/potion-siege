// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/ja';

export const home: Widen<typeof en> = {
  title: 'ポーションシージ',
  crystals: 'クリスタル',
  stage: 'ステージ {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: '塔 {n}階',
  play: '出陣',
  potions: 'ポーション',
  workshop: '工房',
  tabs: { potions: 'ポーション', workshop: '工房', battle: '出陣', codex: '図鑑', shop: 'ショップ' },
  start: '戦闘開始！',
  lineup: '編成',
  bench: '控え',
  lineupHint: '編成中のポーションをタップして控えと入れ替え',
  lineupPick: '次に外すポーションをタップ',
  unlockAt: 'ステージ{n}クリアで解放',
  unlockFloor: '塔の{n}階到達で解放',
  rust: '命中した機械をサビさせる：1スタックごとに受けるダメージ +{p}%（最大{n}スタック）',
  soon: '近日公開',
  damageNow: 'ダメージ +{p}%',
  heroDamage: 'レベルごとにダメージ +{p}%、現在 +{n}%',
  heroNext: 'Lv {n}：ダメージ +{p}%',
  level: 'Lv {n}',
  levelOf: 'Lv {n}/{max}',
  noCrystals: 'クリスタルが足りない',
  paceHeld: '次のバトルのあとで、さらに強化できる',
  baseCards: '初期スキルカード',
  unlockSkill: 'スキルカード「{name}」を解放',
  unlockRecipe: 'レシピ「{name}」を解放',
  recipeNeeds: '{with}の同時出陣が必要',
  perk: {
    fireBurnPlus: '「燃焼」ダメージ +60%',
    arcaneMarkPlus: '「秘術の刻印」効果 +50%',
    iceFreezePlus: 'すべての凍結時間 +50%',
    lightningStaticPlus: '「静電気」ダメージ +50%',
    poisonRustPlus: 'サビ1スタックごとの効果 +50%',
    windPushPlus: 'ノックバック +50%、ボイラーゴーレムもブリキ兵と同じだけ吹き飛ぶ',
    ...potions.perk,
  },
  perkLate: { sharp: 'ダメージ +{p}%', deep: 'Lv 10 の特典 +{p}% 強化', keen: 'さらにダメージ +{p}%', aura: '全ポーションのダメージ +{p}%' },
  role: { arcane: '単体', fire: '範囲', ice: '減速', lightning: '連鎖', poison: '継続ダメージ', wind: 'ノックバック', ...potions.role },
  nextUnlock: 'Lv {n}：{what}',
  maxed: '最大',
  shop: {
    wall: { name: '厚い城壁', desc: '城壁HP +{p}%' },
    startGold: { name: 'おこづかい', desc: '初期ゴールド +{n}' },
    crystals: { name: 'クリスタルふるい', desc: '毎バトルのクリスタル +{p}%' },
    lab: { name: '錬金ラボ', desc: '全ポーションのダメージ +{p}%' },
    now: '現在：{text}',
    next: '次：{text}',
    none: 'ボーナスなし',
  },
};
