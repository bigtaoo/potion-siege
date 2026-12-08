// The story's words in German. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Ich bin Merrick, der Alchemist der Burg. Ein verschütteter Tropfen Lebenselixier – und meine Tränke sind erwacht!',
      b: 'Der Zahnradkönig im Uhrturm will, dass die ganze Welt in seinem Takt tickt.',
      c: 'Seine Uhrwerk-Armee kommt nicht nur in einer Welle. Braue, mische und halte die Mauer!',
      sign: '— Merrick',
    },
    card: {
      foes: 'Neue Feinde',
      skip: 'Tippen zum Überspringen',
      line: {
        outskirts: 'Zinnsoldaten strömen aus den Fabriktoren.',
        snowfield: 'Draußen im Schnee hat ein Uhrturm laufen gelernt.',
        railyard: 'Hier fahren die Züge pünktlich – und die Armee auch.',
        foundry: 'Hier wird die Armee geschmiedet. Vorsicht vor den Ambossen: Sie springen.',
        clocktower: 'Der Turm des Zahnradkönigs. Brich seinen Takt für immer!',
      },
    },
    boss: {
      boss: 'Volldampf voraus! Mauern sind zum Plattmachen da.',
      clock: 'Tick, tack. Deine Zeit ist um.',
      tripod: 'Unter meiner Glocke kann mich nichts berühren.',
      anvil: 'Hammer und Amboss – und du mittendrin!',
      gear: 'Alles dreht sich in meinem Takt!',
    },
    trait: {
      grunt: 'Marschiert in Massen: allein schwach, in Scharen gefährlich',
      runner: 'Schnell: flitzt der Menge voraus, zerbricht aber leicht',
      brute: 'Robust: langsam, steckt viel ein und trifft die Mauer hart',
      boss: 'Dampf und Panzer: keine Tricks, nur viele LP und harte Schläge gegen die Mauer',
    },
  },
};
