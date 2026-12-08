// The story's words in Korean. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: '나는 성의 연금술사 메릭이에요. 생명의 영약을 한 방울 흘렸더니 물약병들이 모두 살아났어요!',
      b: '시계탑의 톱니 왕은 온 세상이 자기 박자에만 맞춰 움직이길 원해요.',
      c: '그의 태엽 군단은 한 웨이브로 끝나지 않아요. 소환하고, 합성하고, 성벽을 지키세요!',
      sign: '— 메릭',
    },
    card: {
      foes: '새로운 적',
      skip: '탭하여 건너뛰기',
      line: {
        outskirts: '양철 병정들이 공장 문에서 쏟아져 나와요.',
        snowfield: '눈밭에서 시계탑 하나가 걷는 법을 배웠어요.',
        railyard: '이곳 기차는 시간을 정확히 지켜요. 군대도 마찬가지고요.',
        foundry: '군단이 만들어지는 곳이에요. 모루를 조심하세요. 뛰어올라요.',
        clocktower: '톱니 왕의 시계탑이에요. 그 박자를 완전히 깨뜨리세요!',
      },
    },
    boss: {
      boss: '전속력 전진! 성벽은 납작하게 밀어 버리라고 있는 거다.',
      clock: '째깍, 째깍. 너희 시간은 끝났다.',
      tripod: '내 유리종 아래에선 아무것도 날 건드릴 수 없다.',
      anvil: '망치와 모루, 그 사이에 너희가 있지!',
      gear: '만물은 내 박자에 맞춰 돈다!',
    },
    trait: {
      grunt: '무리 지어 행진: 혼자선 약하지만 많으면 위험해요',
      runner: '빠름: 무리 앞으로 뛰쳐나오지만 쉽게 부서져요',
      brute: '튼튼함: 느리지만 오래 버티고 성벽을 세게 쳐요',
      boss: '증기와 장갑: 꼼수 없이 체력이 많고 성벽을 세게 들이받아요',
    },
  },
};
