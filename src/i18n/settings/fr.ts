// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Bloqueur de pub actif : pas de récompenses par pub',
  tab: {
    elsewhere: 'Le jeu est ouvert dans un autre onglet, ta progression y est enregistrée.',
    playHere: 'Jouer ici',
  },
  lang: { name: 'Français' },
  sound: { language: 'Langue', settings: 'Paramètres', music: 'Musique', sfx: 'Sons', shake: 'Moins de tremblements', haptics: 'Vibration', hints: 'Astuces', hintsEarly: 'Toujours actif pendant les {n} premiers combats', on: 'OUI', off: 'NON', privacy: 'Pubs et vie privée', policy: 'Confidentialité', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Conditions', imprint: 'Mentions légales' },
  rotate: 'Tenez le téléphone à la verticale',
  privacy: {
    title: 'Statistiques de jeu',
    ask: 'Pouvons-nous compter comment tu joues ? Le jeu envoie des données anonymes (vague atteinte, durée des combats, fusions) avec un identifiant aléatoire, pour l’équilibrer. Aucun nom, aucun profil publicitaire. Tu peux changer cela à tout moment dans les Paramètres.',
    allow: 'Autoriser',
    decline: 'Non merci',
    setting: 'Partager les stats',
    id: 'ID joueur : {id}',
    noId: 'Aucun ID joueur : rien n’a été envoyé depuis cet appareil.',
    idHelp: 'Pour consulter ou supprimer tes données, envoie cet ID à support@gamestao.com.',
    copy: 'Copier',
    copied: 'Copié',
    copyFailed: 'Échec',
  },
  update: {
    title: 'Mise à jour disponible',
    body: 'Une nouvelle version du jeu est prête. Le téléchargement prend un instant, puis le jeu redémarre.',
    version: 'Version {v}',
    now: 'Mettre à jour',
    later: 'Plus tard',
    downloading: 'Téléchargement…',
    wait: 'Garde l’app ouverte. Le jeu redémarre tout seul à la fin du téléchargement.',
    percent: '{n} %',
    restarting: 'Redémarrage…',
    failedTitle: 'Échec du téléchargement',
    failed: 'Vérifie ta connexion et réessaie. Tu peux continuer à jouer avec ta version.',
    retry: 'Réessayer',
    close: 'Fermer',
  },
};
