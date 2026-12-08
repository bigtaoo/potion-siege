// The story's words in French. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Je suis Merrick, l’alchimiste du château. Une goutte d’élixir de vie renversée, et mes potions se sont réveillées !',
      b: 'Le Roi Rouage, dans son beffroi, veut que le monde entier batte à son rythme.',
      c: 'Son Armée mécanique ne s’arrêtera pas à une vague. Prépare, mélange et tiens le mur !',
      sign: '— Merrick',
    },
    card: {
      foes: 'Nouveaux ennemis',
      skip: 'Touche pour passer',
      line: {
        outskirts: 'Les soldats de plomb sortent en masse des portes de l’usine.',
        snowfield: 'Dans la neige, une horloge a appris à marcher.',
        railyard: 'Ici, les trains sont à l’heure, et l’armée aussi.',
        foundry: 'C’est ici que l’armée est forgée. Gare aux enclumes : elles sautent.',
        clocktower: 'Le beffroi du Roi Rouage. Brise son rythme pour de bon !',
      },
    },
    boss: {
      boss: 'En avant toute ! Les murs, c’est fait pour être aplatis.',
      clock: 'Tic, tac. Ton heure est venue.',
      tripod: 'Sous ma cloche, rien ne peut m’atteindre.',
      anvil: 'Le marteau et l’enclume, et toi au milieu !',
      gear: 'Tout tourne à mon rythme !',
    },
    trait: {
      grunt: 'Marche en foule : faible seul, dangereux en nombre',
      runner: 'Rapide : file devant la foule, mais se brise vite',
      brute: 'Coriace : lent, encaisse beaucoup et frappe fort le mur',
      boss: 'Vapeur et blindage : pas de ruse, juste beaucoup de PV et de gros coups au mur',
    },
  },
};
