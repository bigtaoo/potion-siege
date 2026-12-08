import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in French.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'Jeu et accessibilité',
    autoMerge: 'Fusion auto',
    autoMergeHow: 'Grille pleine : la plus basse paire fusionne',
    colorblind: 'Repères daltoniens',
    bigText: 'Grand texte',
    keys: 'Clavier',
    key: {
      space: 'Espace',
      summon: 'Invoquer',
      upgrade: 'Améliorer',
      cast: 'Sort : foule · devant · le plus fort',
      pick: 'Choisir une carte',
      pause: 'Mettre en pause',
      close: 'Fermer un panneau',
      speed: 'Vitesse',
    },
  },
};
