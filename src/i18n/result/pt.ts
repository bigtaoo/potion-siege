// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Vitória!',
  lost: 'A muralha caiu',
  stats: 'Onda {wave}   Abates {kills}   Tempo {time}',
  revive: 'Reviver: muralha cheia',
  reward: '+{n}',
  earned: 'Ganhos',
  firstClear: 'Fase vencida! A próxima está liberada',
  unlockHero: '{name} desbloqueado!',
  doubled: '×2',
  doublesLeft: 'Restam {n}/{total} hoje',
  mvp: 'MVP',
  tips: 'Como ficar mais forte',
  tip: {
    potions: { name: 'Evoluir poções', desc: 'Cada nível aumenta o dano' },
    workshop: { name: 'Oficina', desc: 'Muralha mais grossa, mais ouro inicial' },
    stage: { name: 'Trocar de fase', desc: 'Ganhe cristais numa fase mais fácil' },
    now: 'Faça isto',
  },
  continue: 'Continuar',
  feedback: { ask: 'Está curtindo o Potion Siege?', note: 'Algo a nos dizer? (opcional)', send: 'Enviar', thanks: 'Obrigado!', skip: 'Agora não' },
  nextStage: 'Próxima fase',
  back: 'Início',
};
