// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/ko';

export const home: Widen<typeof en> = {
  title: '포션 시즈',
  crystals: '크리스탈',
  stage: '스테이지 {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: '탑 {n}층',
  play: '출전',
  potions: '포션',
  workshop: '공방',
  tabs: { potions: '포션', workshop: '공방', battle: '전투', codex: '도감', shop: '상점' },
  start: '전투 시작!',
  lineup: '출전 편성',
  bench: '대기',
  lineupHint: '편성된 포션을 눌러 대기 포션과 바꾸세요',
  lineupPick: '이제 뺄 포션을 누르세요',
  unlockAt: '스테이지 {n} 클리어 시 해금',
  unlockFloor: '탑 {n}층 도달 시 해금',
  rust: '맞은 기계를 녹슬게 해요: 중첩마다 받는 모든 피해 +{p}%, 최대 {n}중첩',
  soon: '곧 공개',
  damageNow: '피해 +{p}%',
  heroDamage: '레벨당 피해 +{p}%, 현재 +{n}%',
  heroNext: 'Lv {n}: 피해 +{p}%',
  level: 'Lv {n}',
  levelOf: 'Lv {n}/{max}',
  noCrystals: '크리스탈이 부족해요',
  paceHeld: '다음 전투 후에 더 강화할 수 있어요',
  baseCards: '기본 스킬 카드',
  unlockSkill: '{name} 카드 해금',
  unlockRecipe: '{name} 레시피 해금',
  recipeNeeds: '{with}도 함께 출전해야 해요',
  perk: {
    fireBurnPlus: '화상 피해 +60%',
    arcaneMarkPlus: '비전 표식 효과 +50%',
    iceFreezePlus: '모든 빙결 지속 시간 +50%',
    lightningStaticPlus: '정전기 피해 +50%',
    poisonRustPlus: '녹 중첩당 효과 +50%',
    windPushPlus: '넉백 +50%, 보일러 골렘도 양철 병정만큼 멀리 날아가요',
    ...potions.perk,
  },
  perkLate: { sharp: '피해 +{p}%', deep: 'Lv 10 특전 +{p}% 강화', keen: '피해 +{p}% 추가', aura: '모든 포션 피해 +{p}%' },
  role: { arcane: '단일 대상', fire: '범위', ice: '둔화', lightning: '연쇄', poison: '지속 피해', wind: '넉백', ...potions.role },
  nextUnlock: '레벨 {n}: {what}',
  maxed: '최대',
  shop: {
    wall: { name: '두꺼운 성벽', desc: '성벽 체력 +{p}%' },
    startGold: { name: '용돈', desc: '시작 골드 +{n}' },
    crystals: { name: '크리스탈 거름망', desc: '전투마다 크리스탈 +{p}%' },
    lab: { name: '연금술 연구소', desc: '모든 물약 피해 +{p}%' },
    now: '현재: {text}',
    next: '다음: {text}',
    none: '보너스 없음',
  },
};
