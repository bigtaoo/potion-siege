// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: '新手礼物：每玩一天领一份，共 7 份',
    upgrade: '用钻石升级药剂，伤害更高',
    toBattle1: '去第 {n} 关试试变强的药剂！',
    toBattle: '继续第 {n} 关！',
    login: '每天签到，第 7 天有大奖',
    tasks: '完成每日任务领钻石',
    workshop: '工坊升级对每瓶药剂都有效',
    codex: '成就会一直给你钻石',
    shop: '商店每天送一个免费宝箱',
    challenge: '每日挑战：特殊规则，奖励更多',
    skip: '跳过',
    upgrade2: '强化一次，换一个新技能',
    stars: '城墙剩 50% 得 2 星、80% 得 3 星，星星能换宝箱',
    pickTip: '标着推荐的技能最配你现在的药剂',
    lineup: '新药剂到了：点它换进出战阵容',
    chapterChest: '章节通关：打开章节宝箱',
    starChest: '星星攒满了一个宝箱：打开它',
    endless: '无尽模式开放了：你能守住几波？',
    hard: '困难模式开放了：更难的关卡，更多星星',
    sieve: '晶石筛：之后每场战斗都多拿晶石',
    castTip: '把指挥官拖到敌群上，自己瞄准法术',
    flyerTip: '火和雷对飞行敌人伤害最高，第 10 关起还有风',
    speedTip: '这关赢过：点 ×1 切到 1.5 倍速',
  },
  tutorial: {
    step: '新手教学 {n}/{total}',
    skip: '跳过',
    skipSure: '确定？再点一次',
    summon: '点击召唤，召来一瓶药剂',
    merge: '两瓶相同的药剂！把它们拖到一起，合成一瓶更强的药剂',
    more: '还没有相同的一对：再点召唤，多召来一瓶药剂',
    upgrade: '金币够了：点击强化，学一个技能',
    pick: '三张卡选一张，技能整局有效；以后再选到同一个会升级',
  },
};
