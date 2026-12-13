// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: 'Blokada reklam włączona: brak nagród za reklamy',
  tab: {
    elsewhere: 'Gra jest otwarta w innej karcie i tam zapisuje się twój postęp.',
    playHere: 'Graj tutaj',
  },
  lang: { name: 'Polski' },
  sound: { language: 'Język', settings: 'Ustawienia', music: 'Muzyka', sfx: 'Dźwięk', shake: 'Mniej wstrząsów', haptics: 'Wibracje', hints: 'Podpowiedzi', hintsEarly: 'Zawsze włączone w pierwszych {n} bitwach', on: 'WŁ.', off: 'WYŁ.', privacy: 'Prywatność reklam', policy: 'Polityka prywatności', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: 'Regulamin', imprint: 'Nota prawna' },
  rotate: 'Obróć telefon pionowo',
  privacy: {
    title: 'Statystyki gry',
    ask: 'Czy możemy liczyć, jak grasz? Gra wysyła anonimowe dane (osiągnięta fala, długość bitew, połączenia) z losowym ID, abyśmy mogli ją zbalansować. Bez imienia, bez profilu reklamowego. Możesz to zmienić w Ustawieniach w każdej chwili.',
    allow: 'Zezwól',
    decline: 'Nie, dziękuję',
    setting: 'Udostępniaj dane',
    id: 'ID gracza: {id}',
    noId: 'Brak ID gracza: z tego urządzenia nic nie wysłano.',
    idHelp: 'Aby zobaczyć lub usunąć swoje dane, wyślij to ID na support@gamestao.com.',
    copy: 'Kopiuj',
    copied: 'Skopiowano',
    copyFailed: 'Nie skopiowano',
  },
  update: {
    title: 'Dostępna aktualizacja',
    body: 'Nowa wersja gry jest gotowa. Pobieranie potrwa chwilę, potem gra uruchomi się ponownie.',
    version: 'Wersja {v}',
    now: 'Aktualizuj',
    later: 'Później',
    downloading: 'Pobieranie…',
    wait: 'Nie zamykaj aplikacji. Gra uruchomi się ponownie sama po pobraniu.',
    percent: '{n}%',
    restarting: 'Ponowne uruchamianie…',
    failedTitle: 'Pobieranie nieudane',
    failed: 'Sprawdź połączenie i spróbuj ponownie. Możesz dalej grać w obecną wersję.',
    retry: 'Ponów',
    close: 'Zamknij',
  },
};
