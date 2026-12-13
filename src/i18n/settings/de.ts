// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Werbeblocker an: Belohnungen per Werbung sind aus',
  tab: {
    elsewhere: 'Das Spiel ist in einem anderen Tab offen, dein Fortschritt wird dort gespeichert.',
    playHere: 'Hier spielen',
  },
  lang: { name: 'Deutsch' },
  sound: { language: 'Sprache', settings: 'Einstellungen', music: 'Musik', sfx: 'Effekte', shake: 'Weniger Wackeln', haptics: 'Vibration', hints: 'Hinweise', hintsEarly: 'In den ersten {n} Kämpfen immer an', on: 'AN', off: 'AUS', privacy: 'Werbung & Datenschutz', policy: 'Datenschutz', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'AGB', imprint: 'Impressum' },
  rotate: 'Bitte das Handy hochkant halten',
  privacy: {
    title: 'Spielstatistik',
    ask: 'Dürfen wir zählen, wie du spielst? Das Spiel sendet anonyme Spieldaten (erreichte Welle, Kampfdauer, Mischungen) mit einer zufälligen Spieler-ID, damit wir es ausbalancieren können. Kein Name, kein Werbeprofil. Du kannst das jederzeit in den Einstellungen ändern.',
    allow: 'Erlauben',
    decline: 'Nein danke',
    setting: 'Statistik teilen',
    id: 'Spieler-ID: {id}',
    noId: 'Keine Spieler-ID: Von diesem Gerät wurde nichts gesendet.',
    idHelp: 'Um deine Daten einzusehen oder zu löschen, schick diese ID an support@gamestao.com.',
    copy: 'Kopieren',
    copied: 'Kopiert',
    copyFailed: 'Fehlgeschlagen',
  },
  update: {
    title: 'Update verfügbar',
    body: 'Eine neue Version des Spiels ist bereit. Der Download dauert einen Moment, dann startet das Spiel neu.',
    version: 'Version {v}',
    now: 'Aktualisieren',
    later: 'Später',
    downloading: 'Wird geladen…',
    wait: 'Lass die App offen. Das Spiel startet von selbst neu, wenn der Download fertig ist.',
    percent: '{n} %',
    restarting: 'Startet neu…',
    failedTitle: 'Download fehlgeschlagen',
    failed: 'Prüfe deine Verbindung und versuche es erneut. Du kannst mit deiner Version weiterspielen.',
    retry: 'Erneut',
    close: 'Schließen',
  },
};
