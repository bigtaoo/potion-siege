// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Prezent powitalny: jeden za każdy dzień gry, razem 7',
    upgrade: 'Wydaj kryształy na miksturę: mocniej uderza',
    toBattle1: 'Spróbuj etapu {n} z mocniejszymi miksturami!',
    toBattle: 'Dalej, etap {n}!',
    login: 'Wpadaj codziennie: 7. dzień to główna nagroda',
    tasks: 'Wykonuj zadania dzienne za kryształy',
    workshop: 'Ulepszenia warsztatu pomagają każdej miksturze',
    codex: 'Osiągnięcia wciąż dają kryształy',
    shop: 'Sklep daje darmową skrzynię każdego dnia',
    challenge: 'Wyzwanie dnia: specjalne zasady, większe nagrody',
    skip: 'Pomiń',
    upgrade2: 'Ulepsz raz, by zdobyć nową umiejętność',
    stars: 'Mur na 50%: 2 gwiazdki, na 80%: 3. Gwiazdki otwierają skrzynie',
    pickTip: 'Polecany wybór najlepiej pasuje do twoich mikstur',
    lineup: 'Nowa mikstura: dotknij, by dodać ją do składu',
    chapterChest: 'Rozdział ukończony: otwórz jego skrzynię',
    starChest: 'Gwiazdki wypełniły skrzynię: otwórz ją',
    endless: 'Tryb bez końca otwarty: ile fal wytrzymasz?',
    hard: 'Tryb trudny otwarty: twardsze etapy, więcej gwiazdek',
    sieve: 'Sito kryształów: więcej kryształów z każdej bitwy',
    castTip: 'Przeciągnij dowódcę na tłum, by celować samemu',
    flyerTip: 'Ogień i błyskawica najmocniej ranią latających, a od etapu 10 też wiatr',
    speedTip: 'Już tu wygrana: dotknij ×1, by grać 1,5× szybciej',
  },
  tutorial: {
    step: 'Samouczek {n}/{total}',
    skip: 'Pomiń',
    skipSure: 'Na pewno? Stuknij znowu',
    summon: 'Dotknij „Przyzwij”, by uwarzyć miksturę',
    merge: 'Dwie takie same mikstury! Przeciągnij jedną na drugą, by połączyć je w silniejszą',
    more: 'Nie ma jeszcze pary: dotknij „Przyzwij” po kolejną miksturę',
    upgrade: 'Masz złoto na ulepszenie: dotknij „Ulepsz”, by poznać umiejętność',
    pick: 'Wybierz jedną z trzech kart umiejętności. Działa przez całą walkę, a ponowny wybór tej samej ją ulepsza',
  },
};
