// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: '승리!',
  lost: '성벽이 무너졌어요',
  stats: '웨이브 {wave}   처치 {kills}   시간 {time}',
  revive: '부활: 성벽 완전 회복',
  reward: '+{n}',
  earned: '획득',
  firstClear: '스테이지 클리어! 다음 스테이지가 열렸어요',
  unlockHero: '{name} 해금!',
  doubled: '×2',
  doublesLeft: '오늘 {n}/{total}회 남음',
  mvp: 'MVP',
  tips: '강해지는 방법',
  tip: {
    potions: { name: '포션 레벨 업', desc: '레벨마다 피해가 올라요' },
    workshop: { name: '공방', desc: '더 두꺼운 성벽, 더 많은 시작 골드' },
    stage: { name: '스테이지 바꾸기', desc: '쉬운 스테이지에서 크리스탈 모으기' },
    now: '먼저 하기',
  },
  continue: '계속',
  feedback: { ask: '포션 시즈, 재미있게 하고 계세요?', note: '하고 싶은 말이 있나요? (선택)', send: '보내기', thanks: '고마워요!', skip: '다음에' },
  nextStage: '다음 스테이지',
  back: '홈',
};
