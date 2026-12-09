// The army's words in Russian. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Крот-бур',
    shield: 'Черепаха-щитоносец',
    mortar: 'Миномёт на ходулях',
    egg: 'Латунное яйцо',
    mite: 'Шестерёночный клещ',
    beacon: 'Заводной маяк',
  },
  codex: {
    trait: {
      mole: 'Роет: под землёй вне досягаемости от 30% до 75% пути; замедленный не может рыть',
      shield: 'Клёпаный щит: первым принимает удары; яд, ожоги, молния и свет обходят его',
      mortar: 'Обстреливает стену издалека каждые 4 с; ветер сбивает его с позиции',
      egg: 'Раскалывается на 2 шестерёночных клеща',
      mite: 'Вылупился из латунного яйца: крошечный и быстрый',
      beacon: 'Каждые 8 с заводит ближнее войско и каждые 10 с высылает 2 солдат',
    },
    tag: { mole: 'Роет', shield: 'Щит', mortar: 'Обстрел', egg: 'Вылупляет', mite: 'Рой' },
    counter: {
      egg: 'Огонь разом сметает клещей',
    },
  },
  goal: {
    hold: 'Продержись',
    escort: 'Сопровождение',
    beacon: 'Разбей маяк',
    holdDo: 'Продержись {time}',
    escortDo: 'Доведи обоз до стены',
    beaconDo: 'Разбей заводной маяк',
    cart: 'Обоз',
    cartLost: 'Обоз уничтожен',
  },
};

// S18's potions' words ride in the same chunk.
export { kinds2 } from '../kinds2/ru';
