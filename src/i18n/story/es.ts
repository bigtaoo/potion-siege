// The story's words in Spanish. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Soy Merrick, el alquimista del castillo. Se me cayó una gota de elixir de vida y ¡mis pociones despertaron!',
      b: 'El Rey Engranaje, en su torre del reloj, quiere que todo el mundo marche a su compás.',
      c: 'Su Ejército de relojería no se detendrá en una oleada. ¡Prepara, mezcla y defiende la muralla!',
      sign: '— Merrick',
    },
    card: {
      foes: 'Nuevos enemigos',
      skip: 'Toca para saltar',
      line: {
        outskirts: 'Los soldaditos de plomo salen en tropel por las puertas de la fábrica.',
        snowfield: 'En la nieve, una torre del reloj ha aprendido a caminar.',
        railyard: 'Aquí los trenes llegan puntuales, y el ejército también.',
        foundry: 'Aquí se forja el ejército. Cuidado con los yunques: saltan.',
        clocktower: 'La torre del Rey Engranaje. ¡Rompe su compás para siempre!',
      },
    },
    boss: {
      boss: '¡A todo vapor! Las murallas están para aplastarlas.',
      clock: 'Tic, tac. Se te acabó el tiempo.',
      tripod: 'Bajo mi campana, nada puede tocarme.',
      anvil: '¡Martillo y yunque, y tú en medio!',
      gear: '¡Todo gira a mi compás!',
    },
    trait: {
      grunt: 'Marcha en masa: débil solo, peligroso en número',
      runner: 'Rápido: se adelanta a la multitud, pero se rompe fácil',
      brute: 'Resistente: lento, aguanta mucho y golpea fuerte la muralla',
      boss: 'Vapor y blindaje: sin trucos, solo mucha vida y golpes duros a la muralla',
    },
  },
};
