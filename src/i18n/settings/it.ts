// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Blocco annunci attivo: niente ricompense con annunci',
  tab: {
    elsewhere: 'Il gioco è aperto in un’altra scheda e i tuoi progressi vengono salvati lì.',
    playHere: 'Gioca qui',
  },
  lang: { name: 'Italiano' },
  sound: { language: 'Lingua', settings: 'Impostazioni', music: 'Musica', sfx: 'Effetti', shake: 'Riduci scosse', haptics: 'Vibrazione', hints: 'Suggerimenti', hintsEarly: 'Sempre attivo nelle prime {n} battaglie', on: 'SÌ', off: 'NO', privacy: 'Scelte privacy annunci', policy: 'Informativa privacy', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Termini', imprint: 'Note legali' },
  rotate: 'Tieni il telefono in verticale',
  privacy: {
    title: 'Statistiche di gioco',
    ask: 'Possiamo contare come giochi? Il gioco invia dati anonimi (ondata raggiunta, durata delle battaglie, fusioni) con un ID casuale, per bilanciarlo. Nessun nome, nessun profilo pubblicitario. Puoi cambiarlo quando vuoi nelle Impostazioni.',
    allow: 'Consenti',
    decline: 'No, grazie',
    setting: 'Condividi dati',
    id: 'ID giocatore: {id}',
    noId: 'Nessun ID giocatore: da questo dispositivo non è stato inviato nulla.',
    idHelp: 'Per vedere o cancellare i tuoi dati, invia questo ID a support@gamestao.com.',
    copy: 'Copia',
    copied: 'Copiato',
    copyFailed: 'Copia fallita',
  },
  update: {
    title: 'Aggiornamento disponibile',
    body: 'Una nuova versione del gioco è pronta. Il download richiede un attimo, poi il gioco si riavvia.',
    version: 'Versione {v}',
    now: 'Aggiorna',
    later: 'Più tardi',
    downloading: 'Download in corso…',
    wait: 'Tieni aperta l’app. Il gioco si riavvia da solo a download finito.',
    percent: '{n}%',
    restarting: 'Riavvio…',
    failedTitle: 'Download non riuscito',
    failed: 'Controlla la connessione e riprova. Puoi continuare a giocare con la tua versione.',
    retry: 'Riprova',
    close: 'Chiudi',
  },
};
