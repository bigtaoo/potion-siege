import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Italian.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'Gioco e accessibilità',
    autoMerge: 'Fusione auto',
    autoMergeHow: 'Griglia piena: si fonde la coppia più bassa',
    colorblind: 'Segni per daltonici',
    bigText: 'Testo grande',
    keys: 'Tastiera',
    key: {
      space: 'Spazio',
      summon: 'Evoca',
      upgrade: 'Potenzia',
      cast: 'Incantesimo: folla · fronte · il più forte',
      pick: 'Scegli una carta',
      pause: 'Pausa',
      close: 'Chiudi un pannello',
      speed: 'Velocità',
    },
  },
};
