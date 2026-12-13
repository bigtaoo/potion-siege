// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Включён блокировщик рекламы: награды за рекламу недоступны',
  tab: {
    elsewhere: 'Игра открыта в другой вкладке, прогресс сохраняется там.',
    playHere: 'Играть здесь',
  },
  lang: { name: 'Русский' },
  sound: { language: 'Язык', settings: 'Настройки', music: 'Музыка', sfx: 'Звуки', shake: 'Меньше тряски', haptics: 'Вибрация', hints: 'Подсказки', hintsEarly: 'В первых {n} боях включено всегда', on: 'ВКЛ', off: 'ВЫКЛ', privacy: 'Реклама и данные', policy: 'Конфиденциальность', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Условия', imprint: 'Выходные данные' },
  rotate: 'Поверните телефон вертикально',
  privacy: {
    title: 'Игровая статистика',
    ask: 'Можно нам учитывать, как ты играешь? Игра отправляет анонимные данные (достигнутая волна, длина боёв, слияния) со случайным ID, чтобы мы могли настроить баланс. Без имени и рекламного профиля. Это можно изменить в Настройках в любой момент.',
    allow: 'Разрешить',
    decline: 'Нет, спасибо',
    setting: 'Делиться данными',
    id: 'ID игрока: {id}',
    noId: 'Нет ID игрока: с этого устройства ничего не отправлено.',
    idHelp: 'Чтобы посмотреть или удалить свои данные, отправь этот ID на support@gamestao.com.',
    copy: 'Копировать',
    copied: 'Скопировано',
    copyFailed: 'Не удалось',
  },
  update: {
    title: 'Доступно обновление',
    body: 'Новая версия игры готова. Загрузка займёт немного времени, затем игра перезапустится.',
    version: 'Версия {v}',
    now: 'Обновить',
    later: 'Позже',
    downloading: 'Загрузка…',
    wait: 'Не закрывайте приложение. Игра перезапустится сама после загрузки.',
    percent: '{n}%',
    restarting: 'Перезапуск…',
    failedTitle: 'Ошибка загрузки',
    failed: 'Проверьте подключение и попробуйте снова. Можно продолжать играть в текущую версию.',
    retry: 'Повторить',
    close: 'Закрыть',
  },
};
