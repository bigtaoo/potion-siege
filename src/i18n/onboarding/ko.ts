// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: '환영 선물: 플레이한 날마다 하나씩, 총 7개',
    upgrade: '크리스탈로 포션 강화: 피해량 증가',
    toBattle1: '강해진 포션으로 스테이지 {n}에 도전!',
    toBattle: '스테이지 {n}로!',
    login: '매일 출석하세요: 7일째 큰 보상',
    tasks: '일일 임무를 완료하고 크리스탈 받기',
    workshop: '공방 강화는 모든 포션에 적용돼요',
    codex: '업적은 계속 크리스탈을 줘요',
    shop: '상점에서 매일 무료 상자를 줘요',
    challenge: '일일 도전: 특별 규칙, 더 큰 보상',
    skip: '건너뛰기',
    upgrade2: '한 번 강화하면 새 스킬 하나',
    stars: '성벽 50%: 별 2개, 80%: 별 3개. 별로 상자를 열어요',
    pickTip: '추천은 지금 포션에 가장 잘 맞는 선택이에요',
    lineup: '새 물약: 탭해서 출전 팀에 넣으세요',
    chapterChest: '챕터 클리어: 상자를 여세요',
    starChest: '별로 상자가 찼어요: 여세요',
    endless: '무한 모드 개방: 몇 웨이브를 버틸까요?',
    hard: '어려움 모드 개방: 더 어려운 스테이지, 더 많은 별',
    sieve: '크리스탈 거름망: 전투마다 크리스탈이 늘어나요',
    castTip: '지휘관을 적 무리로 끌어 직접 조준하세요',
    flyerTip: '비행 적에게는 불과 번개가 가장 강해요. 10스테이지부터는 바람도',
    speedTip: '이긴 적 있는 스테이지: ×1을 탭해 1.5배속',
  },
  tutorial: {
    step: '튜토리얼 {n}/{total}',
    skip: '건너뛰기',
    skipSure: '정말요? 한 번 더 탭',
    summon: '소환을 눌러 포션을 만들어 보세요',
    merge: '같은 포션이 두 개! 하나를 다른 하나 위로 끌어다 놓으면 더 강한 포션으로 합성돼요',
    more: '아직 같은 짝이 없어요: 소환을 한 번 더 눌러 보세요',
    upgrade: '강화할 골드가 모였어요: 강화를 눌러 스킬을 배우세요',
    pick: '스킬 카드 세 장 중 하나를 고르세요. 전투 내내 유지되고, 같은 스킬을 다시 고르면 레벨이 올라요',
  },
};
