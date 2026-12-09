// 潮、岩、影三瓶的词；和 kinds2/en.ts 逐键对应。
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: '潮汐药剂', stone: '岩石药剂', umbra: '暗影药剂' },
  role: { tide: '浪 · 浸湿', stone: '震 · 眩晕', umbra: '咒印 · 斩杀' },
  temper: {
    tide: '顽皮：咕嘟冒泡、偷笑，冲你甩水',
    stone: '倔：眉压低、慢吞吞点头，坐下就不想动',
    umbra: '孤僻：一闪一闪、斜眼看人，慢慢露出坏笑',
  },
  skill: {
    tideDamage: { name: '涨潮', desc: '潮汐药剂伤害 +40%' },
    tideReach: { name: '涌浪', desc: '浪的范围 +15%' },
    tideSurge: { name: '大浪', desc: '每第 4 道浪变成两倍大' },
    tideRiptide: { name: '离岸流', desc: '浸湿的敌人死时，把浸湿传给身边的敌人' },
    tideStorm: { name: '风暴潮', desc: '导电不受冷却限制，最多打 12 个' },
    stoneDamage: { name: '基岩', desc: '岩石药剂伤害 +40%' },
    stoneReach: { name: '广震', desc: '震的范围 +15%' },
    stoneTremor: { name: '地颤', desc: '首领也会被震晕 0.2 秒（每 4 秒一次）' },
    stoneShatter: { name: '震碎', desc: '一震震碎盾龟的甲片；精英多受 50% 伤害' },
    stoneVolcano: { name: '火山', desc: '岩浆范围 +50%，时间加倍' },
    umbraDamage: { name: '黄昏', desc: '暗影药剂伤害 +40%' },
    umbraHex: { name: '深咒', desc: '带咒印的敌人多受 4% 伤害' },
    umbraReap: { name: '收割', desc: '斩杀线 +3%' },
    umbraNight: { name: '夜幕', desc: '斩杀时把咒印传给身边的敌人' },
    umbraTwilight: { name: '暮光', desc: '日蚀让首领也停 1 秒；光束穿过带咒印的敌人不衰减' },
  },
  perk: {
    tidePlus: '浸湿减速 +5%',
    stonePlus: '眩晕 +0.1 秒',
    umbraPlus: '暗影药剂伤害 +15%',
  },
  talent: {
    tide: {
      a: { name: '远浪', desc: '浪的范围 +25%' },
      b: { name: '久湿', desc: '浸湿时间 +2 秒' },
      c: { name: '回潮', desc: '一道浪打中 5 个以上敌人时，城墙回一点血' },
      d: { name: '暗流', desc: '浸湿的敌人被往回拖一步' },
    },
    stone: {
      a: { name: '余震', desc: '0.5 秒后原地再震一次，40% 伤害' },
      b: { name: '断层', desc: '眩晕 +0.2 秒' },
      c: { name: '护墙', desc: '震到墙边的敌人时，城墙回一点血' },
      d: { name: '滚石', desc: '每第 5 投变成一块沿路滚的大石' },
    },
    umbra: {
      a: { name: '收割', desc: '斩杀线 +4%' },
      b: { name: '长咒', desc: '咒印时间 +3 秒' },
      c: { name: '夜收', desc: '每斩杀一个，指挥官蓄力 +1' },
      d: { name: '分影', desc: '每第 6 投同时打 3 个目标' },
    },
  },
  codex: {
    rx: {
      conduct: '导电',
      flashFreeze: '急冻',
      overgrow: '疯长',
      mud: '泥沼',
      magma: '岩浆',
      sandstorm: '沙暴',
      eclipse: '日蚀',
      blight: '枯萎',
    },
    rxDo: {
      conduct: '电流沿水跑：周围所有浸湿的敌人都挨一下',
      flashFreeze: '浸湿的敌人被冻实',
      overgrow: '根须顺着水蔓延：缠得更久，还传给身边浸湿的敌人',
      mud: '地上留一滩泥，里面的敌人走不快',
      magma: '裂地处冒出岩浆，持续灼烧',
      sandstorm: '风卷起尘土：周围敌人迷了眼，不砍城墙',
      eclipse: '光被吞没：周围敌人致盲停步',
      blight: '带咒印又中毒的敌人死时，把毒传出去',
    },
  },
};
