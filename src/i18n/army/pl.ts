// The army's words in Polish. Key for key with army/en.ts.
import type { Widen } from '../en';
import type { army as en } from './en';

export const army: Widen<typeof en> = {
  enemy: {
    mole: 'Kret wiertacz',
    shield: 'Żółw tarczownik',
    mortar: 'Moździerz na szczudłach',
    egg: 'Mosiężne jajo',
    mite: 'Roztocz zębatkowy',
    beacon: 'Mechaniczna latarnia',
  },
  codex: {
    trait: {
      mole: 'Kopie: poza zasięgiem pod ziemią od 30% do 75% drogi; spowolniony nie może kopać',
      shield: 'Nitowana tarcza: przyjmuje ciosy pierwsza; trucizna, podpalenie, błyskawica i światło ją omijają',
      mortar: 'Ostrzeliwuje mur z daleka co 4 s; wiatr strąca go ze stanowiska',
      egg: 'Pęka na 2 roztocza zębatkowe',
      mite: 'Wykluty z mosiężnego jaja: malutki i szybki',
      beacon: 'Co 8 s nakręca pobliską armię i co 10 s wysyła 2 żołnierzy',
    },
    tag: { mole: 'Kopie', shield: 'Z tarczą', mortar: 'Ostrzeliwuje', egg: 'Wykluwa', mite: 'Rój' },
    counter: {
      mole: 'Spowolniony kret nie może kopać',
      shield: 'Trucizna, błyskawica i światło omijają tarczę',
      mortar: 'Wiatr strąca go ze stanowiska',
      egg: 'Ogień od razu czyści wyklute roztocza',
    },
  },
  goal: {
    hold: 'Przetrwaj',
    escort: 'Eskorta',
    beacon: 'Zniszcz latarnię',
    holdDo: 'Przetrwaj {time}',
    escortDo: 'Doprowadź wóz z zaopatrzeniem do muru',
    beaconDo: 'Zniszcz mechaniczną latarnię',
    cart: 'Wóz z zaopatrzeniem',
    cartLost: 'Wóz z zaopatrzeniem został zniszczony',
  },
};
