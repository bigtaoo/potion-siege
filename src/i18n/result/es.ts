// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: '¡Victoria!',
  lost: 'La muralla ha caído',
  stats: 'Oleada {wave}   Bajas {kills}   Tiempo {time}',
  revive: 'Revivir: muralla llena',
  reward: '+{n}',
  earned: 'Ganado',
  firstClear: '¡Fase superada! La siguiente ya está abierta',
  unlockHero: '¡{name} desbloqueado!',
  doubled: '×2',
  doublesLeft: 'Quedan {n}/{total} hoy',
  mvp: 'MVP',
  tips: 'Cómo hacerte más fuerte',
  tip: {
    potions: { name: 'Mejora tus pociones', desc: 'Cada nivel añade daño' },
    workshop: { name: 'Taller', desc: 'Muralla más gruesa, más oro inicial' },
    stage: { name: 'Cambia de fase', desc: 'Gana cristales en una fase más fácil' },
    now: 'Haz esto',
  },
  continue: 'Continuar',
  feedback: { ask: '¿Te está gustando Potion Siege?', note: '¿Algo que contarnos? (opcional)', send: 'Enviar', thanks: '¡Gracias!', skip: 'Ahora no' },
  nextStage: 'Próxima fase',
  back: 'Inicio',
};
