// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Победа!',
  lost: 'Стена пала',
  stats: 'Волна {wave}   Убито {kills}   Время {time}',
  revive: 'Воскреснуть: стена целая',
  reward: '+{n}',
  earned: 'Получено',
  firstClear: 'Этап пройден! Следующий открыт',
  unlockHero: 'Открыто: {name}!',
  doubled: '×2',
  doublesLeft: 'Осталось сегодня: {n}/{total}',
  mvp: 'MVP',
  tips: 'Как стать сильнее',
  tip: {
    potions: { name: 'Улучшай зелья', desc: 'Каждый уровень добавляет урон' },
    workshop: { name: 'Мастерская', desc: 'Стена толще, золота на старте больше' },
    stage: { name: 'Смени этап', desc: 'Копи кристаллы на этапе полегче' },
    now: 'Сначала это',
  },
  continue: 'Продолжить',
  feedback: { ask: 'Как тебе Potion Siege?', note: 'Хочешь что-то сказать? (необязательно)', send: 'Отправить', thanks: 'Спасибо!', skip: 'Не сейчас' },
  nextStage: 'Дальше',
  back: 'В меню',
};
