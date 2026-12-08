import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Portuguese.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'Jogo e acessibilidade',
    autoMerge: 'Fusão auto',
    autoMergeHow: 'Grade cheia: o par mais baixo se funde',
    colorblind: 'Marcas para daltônicos',
    bigText: 'Texto grande',
    keys: 'Teclado',
    key: {
      space: 'Espaço',
      summon: 'Invocar',
      upgrade: 'Melhorar',
      cast: 'Feitiço: grupo · frente · o mais forte',
      pick: 'Escolher carta',
      pause: 'Pausa',
      close: 'Fechar um painel',
      speed: 'Velocidade',
    },
  },
};
