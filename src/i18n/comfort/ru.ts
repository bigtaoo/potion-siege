import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Russian.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'Игра и удобство',
    autoMerge: 'Автослияние',
    autoMergeHow: 'Полная сетка сливает младшую пару',
    colorblind: 'Метки для дальтоников',
    bigText: 'Крупный текст',
    keys: 'Клавиатура',
    key: {
      space: 'Пробел',
      summon: 'Призыв',
      upgrade: 'Улучшить',
      cast: 'Заклинание: толпа · фронт · сильнейший',
      pick: 'Выбрать карту',
      pause: 'Пауза',
      close: 'Закрыть окно',
      speed: 'Скорость',
    },
  },
};
