// The story's words in Italian. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Sono Merrick, l’alchimista del castello. Mi è caduta una goccia di elisir di vita e le mie pozioni si sono svegliate!',
      b: 'Il Re Ingranaggio, nella sua torre dell’orologio, vuole che il mondo intero vada al suo ritmo.',
      c: 'La sua Armata a Molla non si fermerà a un’ondata. Prepara, mescola e difendi le mura!',
      sign: '— Merrick',
    },
    card: {
      foes: 'Nuovi nemici',
      skip: 'Tocca per saltare',
      line: {
        outskirts: 'I soldatini di stagno escono a frotte dai cancelli della fabbrica.',
        snowfield: 'Nella neve, una torre dell’orologio ha imparato a camminare.',
        railyard: 'Qui i treni sono puntuali, e anche l’esercito.',
        foundry: 'Qui si forgia l’armata. Attento alle incudini: saltano.',
        clocktower: 'La torre del Re Ingranaggio. Spezza il suo ritmo per sempre!',
      },
    },
    boss: {
      boss: 'A tutto vapore! Le mura sono fatte per essere spianate.',
      clock: 'Tic, tac. Il tuo tempo è scaduto.',
      tripod: 'Sotto la mia campana, niente può toccarmi.',
      anvil: 'Martello e incudine, e tu nel mezzo!',
      gear: 'Tutto gira al mio ritmo!',
    },
    trait: {
      grunt: 'Marcia in massa: debole da solo, pericoloso in gruppo',
      runner: 'Veloce: corre davanti alla folla, ma si rompe facilmente',
      brute: 'Resistente: lento, incassa molto e colpisce forte le mura',
      boss: 'Vapore e corazza: niente trucchi, solo tanti PV e colpi pesanti alle mura',
    },
  },
};
