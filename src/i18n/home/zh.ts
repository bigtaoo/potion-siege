// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/zh';

export const home: Widen<typeof en> = {
  title: '药水围城',
  crystals: '晶石',
  stage: '第 {n} 关',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: '塔 {n} 层',
  play: '出战',
  potions: '药剂',
  workshop: '工坊',
  tabs: { potions: '药剂', workshop: '工坊', battle: '出战', codex: '图鉴', shop: '商店' },
  start: '开始战斗',
  lineup: '出战阵容',
  bench: '替补',
  lineupHint: '点击出战的药剂，与替补交换',
  lineupPick: '再点一瓶要换下的药剂',
  unlockAt: '通关第 {n} 关解锁',
  unlockFloor: '炼金塔第 {n} 层解锁',
  rust: '命中使机械生锈：每层受到所有伤害 +{p}%，最多 {n} 层',
  soon: '即将开放',
  damageNow: '伤害 +{p}%',
  heroDamage: '每级伤害 +{p}%，当前 +{n}%',
  heroNext: '升到 Lv {n}：伤害 +{p}%',
  level: 'Lv {n}',
  levelOf: 'Lv {n}/{max}',
  noCrystals: '晶石不足',
  paceHeld: '下一场战斗后可以继续升级',
  baseCards: '初始技能卡',
  unlockSkill: '解锁「{name}」技能卡',
  unlockRecipe: '解锁配方「{name}」',
  recipeNeeds: '需{with}同时在场',
  perk: {
    fireBurnPlus: '「燃烧」伤害 +60%',
    arcaneMarkPlus: '「奥术印记」效果 +50%',
    iceFreezePlus: '所有冻结时间 +50%',
    lightningStaticPlus: '「静电」伤害 +50%',
    poisonRustPlus: '每层锈蚀效果 +50%',
    windPushPlus: '击退 +50%，锅炉魔像也能被吹得和锡兵一样远',
    ...potions.perk,
  },
  perkLate: { sharp: '伤害 +{p}%', deep: 'Lv 10 特技再强 {p}%', keen: '伤害再 +{p}%', aura: '所有药水伤害 +{p}%' },
  role: { arcane: '单体', fire: '范围', ice: '减速', lightning: '连锁', poison: '持续伤害', wind: '击退', ...potions.role },
  nextUnlock: 'Lv {n}：{what}',
  maxed: '已满',
  shop: {
    wall: { name: '厚墙', desc: '城墙生命 +{p}%' },
    startGold: { name: '零花钱', desc: '开局金币 +{n}' },
    crystals: { name: '晶石筛', desc: '每场战斗晶石 +{p}%' },
    lab: { name: '炼金实验室', desc: '所有药水伤害 +{p}%' },
    now: '当前：{text}',
    next: '下一级：{text}',
    none: '暂无加成',
  },
};
