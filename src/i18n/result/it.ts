// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Vittoria!',
  lost: 'Le mura sono cadute',
  stats: 'Ondata {wave}   Uccisioni {kills}   Tempo {time}',
  revive: 'Rinasci: mura piene',
  reward: '+{n}',
  earned: 'Ottenuti',
  firstClear: 'Livello superato! Il prossimo è aperto',
  unlockHero: '{name} sbloccato!',
  doubled: '×2',
  doublesLeft: 'Ancora {n}/{total} oggi',
  mvp: 'MVP',
  tips: 'Come diventare più forte',
  tip: {
    potions: { name: 'Potenzia le pozioni', desc: 'Ogni livello aggiunge danni' },
    workshop: { name: 'Bottega', desc: 'Mura più spesse, più oro iniziale' },
    stage: { name: 'Cambia livello', desc: 'Guadagna cristalli in un livello più facile' },
    now: 'Fai questo',
  },
  continue: 'Continua',
  feedback: { ask: 'Ti sta piacendo Potion Siege?', note: 'Qualcosa da dirci? (facoltativo)', send: 'Invia', thanks: 'Grazie!', skip: 'Non ora' },
  nextStage: 'Prossimo liv.',
  back: 'Menu',
};
