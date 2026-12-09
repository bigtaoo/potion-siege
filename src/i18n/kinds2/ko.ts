// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: '조수 토닉', stone: '바위 토닉', umbra: '그림자 토닉' },
  role: { tide: '파도 · 젖음', stone: '지진 · 기절', umbra: '저주 · 처형' },
  temper: {
    tide: '장난꾸러기: 뽀글뽀글 거품을 내고 킥킥 웃으며 물을 튀겨요',
    stone: '고집쟁이: 눈썹을 내리고 천천히 고개를 끄덕이며 앉아 있길 좋아해요',
    umbra: '새침함: 깜빡깜빡 나타났다 사라지고 곁눈질하다 천천히 씩 웃어요',
  },
  skill: {
    tideDamage: { name: '밀물', desc: '조수 토닉 피해 +40%' },
    tideReach: { name: '너울', desc: '파도 범위 +15%' },
    tideSurge: { name: '해일', desc: '4번째 파도마다 두 배 크기' },
    tideRiptide: { name: '이안류', desc: '젖은 적이 죽으면 주변 모든 적을 적심' },
    tideStorm: { name: '폭풍 해일', desc: '감전이 재사용 대기시간을 무시하고 12명에게 닿음' },
    stoneDamage: { name: '기반암', desc: '바위 토닉 피해 +40%' },
    stoneReach: { name: '넓은 진동', desc: '지진 범위 +15%' },
    stoneTremor: { name: '지진동', desc: '지진이 보스도 0.2초 기절시킴(4초에 한 번)' },
    stoneShatter: { name: '파쇄', desc: '지진이 방패 거북의 방패를 부숨; 정예는 피해 +50%' },
    stoneVolcano: { name: '화산', desc: '마그마 웅덩이 범위 +50%, 지속 시간 2배' },
    umbraDamage: { name: '황혼', desc: '그림자 토닉 피해 +40%' },
    umbraHex: { name: '깊은 저주', desc: '저주받은 적이 받는 피해 +4%' },
    umbraReap: { name: '거두기', desc: '처형 기준선 +3%' },
    umbraNight: { name: '밤의 장막', desc: '처형하면 주변 모든 적에게 저주를 퍼뜨림' },
    umbraTwilight: { name: '박명', desc: '일식이 보스를 1초 멈춤; 광선이 저주받은 적을 온전한 위력으로 관통' },
  },
  perk: {
    tidePlus: '젖음 둔화 +5%',
    stonePlus: '기절 지속 시간 +0.1초',
    umbraPlus: '그림자 토닉 피해 +15%',
  },
  talent: {
    tide: {
      a: { name: '먼 파도', desc: '파도 범위 +25%' },
      b: { name: '긴 젖음', desc: '젖음 지속 시간 +2초' },
      c: { name: '썰물', desc: '5명 이상 맞힌 파도가 성벽을 조금 회복시킴' },
      d: { name: '저류', desc: '젖은 적이 한 걸음 뒤로 끌려감' },
    },
    stone: {
      a: { name: '여진', desc: '0.5초 뒤 땅이 한 번 더 흔들림(피해 40%)' },
      b: { name: '단층', desc: '기절 지속 시간 +0.2초' },
      c: { name: '보루', desc: '성벽에 붙은 적을 흔들면 성벽이 조금 회복됨' },
      d: { name: '구르는 바위', desc: '5번째 투척마다 길을 굴러 내려가는 바위' },
    },
    umbra: {
      a: { name: '수확', desc: '처형 기준선 +4%' },
      b: { name: '긴 저주', desc: '저주 지속 시간 +3초' },
      c: { name: '밤의 수확자', desc: '처형할 때마다 지휘관 충전 +1' },
      d: { name: '갈라진 그림자', desc: '6번째 투척마다 대상 3명을 맞힘' },
    },
  },
  codex: {
    rx: {
      conduct: '감전',
      flashFreeze: '순간 빙결',
      overgrow: '과성장',
      mud: '진흙탕',
      magma: '마그마',
      sandstorm: '모래폭풍',
      eclipse: '일식',
      blight: '마름병',
    },
    rxDo: {
      conduct: '전류가 물을 타고 흐름: 주변의 젖은 적 모두 타격',
      flashFreeze: '젖은 적이 꽁꽁 얼어붙음',
      overgrow: '뿌리가 물길을 따라 뻗음: 더 길어지고 근처의 젖은 적에게 퍼짐',
      mud: '바닥의 진흙 웅덩이가 안의 모든 적을 느리게 함',
      magma: '갈라진 틈에서 마그마가 솟아 땅을 태움',
      sandstorm: '바람이 먼지를 일으킴: 주변 적은 눈이 멀어 성벽을 건드리지 않음',
      eclipse: '빛이 꺼짐: 주변 적이 눈이 멀어 멈춤',
      blight: '저주받고 중독된 적이 죽을 때 독을 퍼뜨림',
    },
  },
};
