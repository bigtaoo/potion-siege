// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. Key
// for key with result/en.ts.
import type { Widen } from '../en';
import type { result as en } from './en';

export const result: Widen<typeof en> = {
  won: 'Victoire !',
  lost: 'Le mur est tombé',
  stats: 'Vague {wave}   Éliminés {kills}   Temps {time}',
  revive: 'Ressusciter : rempart plein',
  reward: '+{n}',
  earned: 'Gagné',
  firstClear: 'Étape réussie ! La suivante est ouverte',
  unlockHero: '{name} débloqué !',
  doubled: '×2',
  doublesLeft: 'Encore {n}/{total} aujourd’hui',
  mvp: 'MVP',
  tips: 'Deviens plus fort',
  tip: {
    potions: { name: 'Monte tes potions', desc: 'Chaque niveau ajoute des dégâts' },
    workshop: { name: 'Atelier', desc: 'Un mur plus épais, plus d’or au départ' },
    stage: { name: 'Change d’étape', desc: 'Gagne des cristaux sur une étape plus facile' },
    now: 'À faire',
  },
  continue: 'Continuer',
  feedback: { ask: 'Potion Siege te plaît jusqu’ici ?', note: 'Quelque chose à nous dire ? (facultatif)', send: 'Envoyer', thanks: 'Merci !', skip: 'Plus tard' },
  nextStage: 'Étape suivante',
  back: 'Accueil',
};
