// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/ru';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Кристаллы',
  stage: 'Этап {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Башня {n}',
  play: 'Играть',
  potions: 'Зелья',
  workshop: 'Мастерская',
  tabs: { potions: 'Зелья', workshop: 'Мастерская', battle: 'Бой', codex: 'Кодекс', shop: 'Лавка' },
  start: 'В бой!',
  lineup: 'Отряд',
  bench: 'Запас',
  lineupHint: 'Нажми на зелье в отряде, чтобы заменить его зельем из запаса',
  lineupPick: 'Теперь нажми на зелье, которое уйдёт',
  unlockAt: 'Пройди этап {n}, чтобы открыть',
  unlockFloor: 'Доберись до {n}-го этажа башни, чтобы открыть',
  rust: 'Удары ржавят машины: +{p}% ко всему получаемому урону за слой (макс. {n})',
  soon: 'Скоро',
  damageNow: 'Урон +{p}%',
  heroDamage: 'Урон +{p}% за уровень, сейчас +{n}%',
  heroNext: 'Ур. {n}: урон +{p}%',
  level: 'Ур. {n}',
  levelOf: 'Ур. {n}/{max}',
  noCrystals: 'Не хватает кристаллов',
  paceHeld: 'Новые улучшения — после следующего боя',
  baseCards: 'Стартовые карты навыков',
  unlockSkill: 'Открывает карту «{name}»',
  unlockRecipe: 'Открывает рецепт «{name}»',
  recipeNeeds: 'Нужно ещё {with} в отряде',
  perk: {
    fireBurnPlus: 'Поджог: урон +60%',
    arcaneMarkPlus: 'Метка магии: эффект +50%',
    iceFreezePlus: 'Любая заморозка длится на 50% дольше',
    lightningStaticPlus: 'Статика: урон +50%',
    poisonRustPlus: 'Каждый слой ржавчины: эффект +50%',
    windPushPlus: 'Отбрасывание +50%: котельный голем летит так же далеко, как оловянный солдат',
    ...potions.perk,
  },
  perkLate: { sharp: 'Урон +{p}%', deep: 'Бонус Ур. 10 сильнее на {p}%', keen: 'Ещё +{p}% урона', aura: 'Все зелья +{p}% урона' },
  role: { arcane: 'Одна цель', fire: 'По площади', ice: 'Замедление', lightning: 'Цепь', poison: 'Урон со временем', wind: 'Отбрасывание', ...potions.role },
  nextUnlock: 'Ур. {n}: {what}',
  maxed: 'МАКС',
  shop: {
    wall: { name: 'Толстые стены', desc: 'ОЗ стены +{p}%' },
    startGold: { name: 'Заначка', desc: 'Золото на старте +{n}' },
    crystals: { name: 'Кристальное сито', desc: 'Кристаллы +{p}% за каждый бой' },
    lab: { name: 'Лаборатория', desc: 'Урон всех зелий +{p}%' },
    now: 'Сейчас: {text}',
    next: 'Далее: {text}',
    none: 'бонуса пока нет',
  },
};
