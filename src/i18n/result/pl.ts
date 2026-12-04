// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Zwycięstwo!',
  lost: 'Mur upadł',
  stats: 'Fala {wave}   Pokonani {kills}   Czas {time}',
  revive: 'Wskrześ: pełny mur',
  reward: '+{n}',
  earned: 'Zdobyto',
  firstClear: 'Etap ukończony! Następny jest otwarty',
  unlockHero: 'Odblokowano: {name}!',
  doubled: '×2',
  doublesLeft: 'Zostało dziś: {n}/{total}',
  mvp: 'MVP',
  tips: 'Jak się wzmocnić',
  tip: {
    potions: { name: 'Ulepszaj mikstury', desc: 'Każdy poziom dodaje obrażeń' },
    workshop: { name: 'Warsztat', desc: 'Grubszy mur, więcej złota na start' },
    stage: { name: 'Zmień etap', desc: 'Zbieraj kryształy na łatwiejszym etapie' },
    now: 'Zrób to',
  },
  continue: 'Dalej',
  feedback: { ask: 'Podoba ci się Potion Siege?', note: 'Chcesz nam coś powiedzieć? (opcjonalnie)', send: 'Wyślij', thanks: 'Dziękujemy!', skip: 'Nie teraz' },
  nextStage: 'Następny etap',
  back: 'Wróć',
};
