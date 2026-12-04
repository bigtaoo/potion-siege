// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Cadeau de bienvenue : un par jour de jeu, 7 en tout',
    upgrade: 'Dépense des cristaux sur une potion : elle frappe plus fort',
    toBattle1: "Essaie l'étape {n} avec tes potions plus fortes !",
    toBattle: "En route pour l'étape {n} !",
    login: 'Reviens chaque jour : le jour 7 offre le gros lot',
    tasks: 'Termine les tâches du jour pour des cristaux',
    workshop: "Les améliorations de l'atelier aident chaque potion",
    codex: 'Les succès rapportent des cristaux sans fin',
    shop: 'La boutique offre un coffre chaque jour',
    challenge: 'Défi du jour : règles spéciales, plus de récompenses',
    skip: 'Passer',
    upgrade2: 'Améliore une fois pour un nouveau pouvoir',
    stars: 'Mur à 50 % : 2 étoiles, à 80 % : 3. Les étoiles ouvrent des coffres',
    pickTip: 'Le choix recommandé va le mieux avec tes potions',
    lineup: "Une nouvelle potion : touche-la pour l'aligner",
    chapterChest: "Chapitre terminé : ouvre son coffre",
    starChest: "Tes étoiles ont rempli un coffre : ouvre-le",
    endless: "Le mode infini est ouvert : combien de vagues tiendras-tu ?",
    hard: "Le mode difficile est ouvert : niveaux plus durs, plus d'étoiles",
    sieve: 'Tamis à cristaux : plus de cristaux à chaque combat',
    castTip: "Glisse le commandant sur la foule pour viser toi-même",
    flyerTip: 'Feu et foudre frappent le plus fort les volants, et le vent dès le niveau 10',
    speedTip: "Déjà gagné ici : touche ×1 pour aller 1,5× plus vite",
  },
  tutorial: {
    step: 'Tutoriel {n}/{total}',
    skip: 'Passer',
    skipSure: 'Sûr ? Touche encore',
    summon: 'Touche Invoquer pour préparer une potion',
    merge: 'Deux potions identiques ! Fais glisser l’une sur l’autre pour en faire une plus forte',
    more: 'Pas encore de paire : touche Invoquer pour une autre potion',
    upgrade: 'Assez d’or pour une amélioration : touche Améliorer pour apprendre une compétence',
    pick: 'Choisis une des trois cartes. Elle dure tout le combat, et reprendre la même compétence la fait monter de niveau',
  },
};
