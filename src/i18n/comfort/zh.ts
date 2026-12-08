import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Chinese.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: '游戏与辅助',
    autoMerge: '自动合成',
    autoMergeHow: '格子满时自动合成最低的一对',
    colorblind: '色盲标记',
    bigText: '大字',
    keys: '键盘',
    key: {
      space: '空格',
      summon: '召唤',
      upgrade: '强化',
      cast: '施法：人群 · 最前 · 最强',
      pick: '选卡',
      pause: '暂停',
      close: '关闭面板',
      speed: '加速',
    },
  },
};
