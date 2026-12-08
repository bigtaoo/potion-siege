import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Polish.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'Gra i dostępność',
    autoMerge: 'Auto-łączenie',
    autoMergeHow: 'Pełna siatka łączy najniższą parę',
    colorblind: 'Znaki dla daltonistów',
    bigText: 'Duży tekst',
    keys: 'Klawiatura',
    key: {
      space: 'Spacja',
      summon: 'Przywołaj',
      upgrade: 'Ulepsz',
      cast: 'Czar: tłum · przód · najsilniejszy',
      pick: 'Wybierz kartę',
      pause: 'Pauza',
      close: 'Zamknij panel',
      speed: 'Tempo',
    },
  },
};
