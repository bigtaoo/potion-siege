import type { Widen } from '../en';
import type { comfort as en } from './en';

// The play and access panel, in Spanish.

export const comfort: Widen<typeof en> = {
  comfort: {
    title: 'Juego y accesibilidad',
    autoMerge: 'Fusión auto',
    autoMergeHow: 'Con la rejilla llena se fusiona la pareja más baja',
    colorblind: 'Marcas para daltónicos',
    bigText: 'Texto grande',
    keys: 'Teclado',
    key: {
      space: 'Espacio',
      summon: 'Invocar',
      upgrade: 'Mejorar',
      cast: 'Hechizo: grupo · frente · el más fuerte',
      pick: 'Elegir carta',
      pause: 'Pausa',
      close: 'Cerrar un panel',
      speed: 'Velocidad',
    },
  },
};
