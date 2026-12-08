import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Japanese.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'プレイと補助',
    autoMerge: '自動合成',
    autoMergeHow: 'マスが埋まると一番低いペアを合成',
    colorblind: '色覚サポート記号',
    bigText: '大きな文字',
    keys: 'キーボード',
    key: {
      space: 'スペース',
      summon: '召喚',
      upgrade: '強化',
      cast: '魔法：群れ・最前・最強',
      pick: 'カードを選ぶ',
      pause: '一時停止',
      close: 'パネルを閉じる',
      speed: '速度',
    },
  },
};
