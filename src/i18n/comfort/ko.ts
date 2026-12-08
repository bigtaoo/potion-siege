import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Korean.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: '플레이 및 접근성',
    autoMerge: '자동 합성',
    autoMergeHow: '칸이 가득 차면 가장 낮은 쌍을 합성',
    colorblind: '색맹 표시',
    bigText: '큰 글씨',
    keys: '키보드',
    key: {
      space: '스페이스',
      summon: '소환',
      upgrade: '강화',
      cast: '주문: 무리 · 맨 앞 · 가장 강한 적',
      pick: '카드 선택',
      pause: '일시정지',
      close: '패널 닫기',
      speed: '속도',
    },
  },
};
