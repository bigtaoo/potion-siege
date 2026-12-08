// Each potion's temperament in a line, for the codex. Key for key with temper/en.ts.
import type { Widen } from '../en';
import type { tempers as en } from './en';

export const tempers: Widen<typeof en> = {
  temper: {
    fire: '急性子：等不及下一次投掷',
    ice: '害羞又安静：慢慢眨眼，时不时打个哆嗦',
    lightning: '多动：一抽一抽，从不消停',
    poison: '狡猾：斜眼偷看，嘿嘿一笑',
    wind: '飘逸：飘来飘去，转个圈',
    arcane: '得意：高高浮在一切之上',
    light: '骄傲：挺起胸膛，冲你眨眼',
    metal: '稳重：跺一跺脚，点一点头',
    vine: '懒洋洋：随风摇摆，打个哈欠',
  },
};
