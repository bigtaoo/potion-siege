import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in German.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'Spiel & Hilfen',
    autoMerge: 'Auto-Mischen',
    autoMergeHow: 'Volles Raster mischt das niedrigste Paar',
    colorblind: 'Farbenblind-Zeichen',
    bigText: 'Große Schrift',
    keys: 'Tastatur',
    key: {
      space: 'Leertaste',
      summon: 'Beschwören',
      upgrade: 'Verbessern',
      cast: 'Zauber: Menge · vorne · Stärkster',
      pick: 'Karte wählen',
      pause: 'Pause',
      close: 'Fenster schließen',
      speed: 'Tempo',
    },
  },
};
