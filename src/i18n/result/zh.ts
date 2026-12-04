// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: '胜利！',
  lost: '城墙被攻破了',
  stats: '第 {wave} 波   击杀 {kills}   用时 {time}',
  revive: '复活：城墙回满',
  reward: '+{n}',
  earned: '获得晶石',
  firstClear: '首次通关！下一关已开启',
  unlockHero: '解锁{name}！',
  doubled: '×2',
  doublesLeft: '今日剩余 {n}/{total} 次',
  mvp: 'MVP',
  tips: '变强攻略',
  tip: {
    potions: { name: '升级药剂', desc: '每升一级伤害都更高' },
    workshop: { name: '工坊强化', desc: '更厚的城墙，更多开局金币' },
    stage: { name: '换个关卡', desc: '回到简单的关卡攒晶石' },
    now: '先做这个',
  },
  continue: '继续',
  feedback: { ask: '到目前为止，好玩吗？', note: '想对我们说点什么？（可选）', send: '发送', thanks: '谢谢！', skip: '以后再说' },
  nextStage: '下一关',
  back: '返回',
};
