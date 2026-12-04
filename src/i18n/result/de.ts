// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Sieg!',
  lost: 'Die Mauer ist gefallen',
  stats: 'Welle {wave}   Besiegt {kills}   Zeit {time}',
  revive: 'Wiederbeleben: volle Mauer',
  reward: '+{n}',
  earned: 'Erhalten',
  firstClear: 'Level geschafft! Das nächste ist offen',
  unlockHero: '{name} freigeschaltet!',
  doubled: '×2',
  doublesLeft: 'Heute noch {n}/{total}',
  mvp: 'MVP',
  tips: 'So wirst du stärker',
  tip: {
    potions: { name: 'Tränke verbessern', desc: 'Jede Stufe bringt mehr Schaden' },
    workshop: { name: 'Werkstatt', desc: 'Dickere Mauer, mehr Startgold' },
    stage: { name: 'Level wechseln', desc: 'Sammle Kristalle in einem leichteren Level' },
    now: 'Zuerst das',
  },
  continue: 'Weiter',
  feedback: { ask: 'Gefällt dir Potion Siege bisher?', note: 'Möchtest du uns etwas sagen? (optional)', send: 'Senden', thanks: 'Danke!', skip: 'Jetzt nicht' },
  nextStage: 'Nächstes Level',
  back: 'Zurück',
};
