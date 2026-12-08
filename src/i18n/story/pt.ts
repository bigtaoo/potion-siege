// The story's words in Portuguese. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Sou Merrick, o alquimista do castelo. Derramei uma gota de elixir da vida e minhas poções acordaram!',
      b: 'O Rei Engrenagem, na torre do relógio, quer que o mundo inteiro siga o seu compasso.',
      c: 'Seu Exército Mecânico não vai parar numa onda só. Prepare, misture e segure a muralha!',
      sign: '— Merrick',
    },
    card: {
      foes: 'Novos inimigos',
      skip: 'Toque para pular',
      line: {
        outskirts: 'Soldadinhos de chumbo saem aos montes pelos portões da fábrica.',
        snowfield: 'Lá na neve, uma torre de relógio aprendeu a andar.',
        railyard: 'Aqui os trens chegam na hora, e o exército também.',
        foundry: 'Aqui o exército é forjado. Cuidado com as bigornas: elas pulam.',
        clocktower: 'A torre do Rei Engrenagem. Quebre o compasso dele de vez!',
      },
    },
    boss: {
      boss: 'A todo vapor! Muralhas existem para ser achatadas.',
      clock: 'Tique, taque. Seu tempo acabou.',
      tripod: 'Sob a minha redoma, nada me atinge.',
      anvil: 'Martelo e bigorna, e você no meio!',
      gear: 'Tudo gira no meu compasso!',
    },
    trait: {
      grunt: 'Marcha em bando: fraco sozinho, perigoso em grupo',
      runner: 'Rápido: dispara à frente da multidão, mas quebra fácil',
      brute: 'Resistente: lento, aguenta muito e bate forte na muralha',
      boss: 'Vapor e blindagem: sem truques, só muita vida e golpes pesados na muralha',
    },
  },
};
