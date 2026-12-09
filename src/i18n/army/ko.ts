// The army's words in Korean. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: '드릴 두더지',
    shield: '방패 거북',
    mortar: '죽마 박격포',
    egg: '황동 알',
    mite: '톱니 진드기',
    beacon: '태엽 등대',
  },
  codex: {
    trait: {
      mole: '굴착: 길의 30%~75% 구간에서는 땅속에 있어 공격할 수 없음. 느려지면 파지 못함',
      shield: '리벳 방패: 먼저 공격을 막음. 독, 화상, 번개, 빛은 방패를 돌아감',
      mortar: '4초마다 멀리서 성벽을 포격. 바람이 받침대에서 떨어뜨림',
      egg: '깨지면 톱니 진드기 2마리가 됨',
      mite: '황동 알에서 부화: 작고 빠름',
      beacon: '8초마다 주변 군대의 태엽을 감고 10초마다 병사 2명을 내보냄',
    },
    tag: { mole: '굴착', shield: '방패', mortar: '포격', egg: '부화', mite: '떼' },
    counter: {
      mole: '느려진 두더지는 파지 못함',
      shield: '독, 번개, 빛은 방패를 돌아감',
      mortar: '바람이 받침대에서 떨어뜨림',
      egg: '불로 진드기를 한 번에 쓸어냄',
    },
  },
  goal: {
    hold: '버티기',
    escort: '호위',
    beacon: '등대 파괴',
    holdDo: '{time} 버티기',
    escortDo: '보급 수레를 성벽까지 호위',
    beaconDo: '태엽 등대를 파괴',
    cart: '보급 수레',
    cartLost: '보급 수레가 파괴됨',
  },
};
