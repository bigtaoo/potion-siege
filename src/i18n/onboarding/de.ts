// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Willkommensgeschenk: eins für jeden Spieltag, 7 insgesamt',
    upgrade: 'Werte einen Trank mit Kristallen auf: mehr Schaden',
    toBattle1: 'Probier Level {n} mit deinen stärkeren Tränken!',
    toBattle: 'Weiter zu Level {n}!',
    login: 'Hol dir jeden Tag die Belohnung: Tag 7 bringt den Hauptpreis',
    tasks: 'Erfülle Tagesaufgaben für Kristalle',
    workshop: 'Werkstatt-Upgrades helfen jedem Trank',
    codex: 'Erfolge bringen immer wieder Kristalle',
    shop: 'Der Laden schenkt dir jeden Tag eine Truhe',
    challenge: 'Tägliche Herausforderung: besondere Regeln, mehr Belohnung',
    skip: 'Überspringen',
    upgrade2: 'Einmal aufwerten: eine neue Fähigkeit',
    stars: 'Mauer bei 50 %: 2 Sterne, bei 80 %: 3 Sterne. Sterne öffnen Truhen',
    pickTip: 'Die Empfehlung passt am besten zu deinen Tränken',
    lineup: 'Ein neuer Trank: tippe ihn an, um ihn aufzustellen',
    chapterChest: 'Kapitel geschafft: öffne seine Truhe',
    starChest: 'Deine Sterne haben eine Truhe gefüllt: öffne sie',
    endless: 'Der Endlosmodus ist offen: wie viele Wellen hältst du?',
    hard: 'Der schwere Modus ist offen: härtere Level, mehr Sterne',
    sieve: 'Kristallsieb: mehr Kristalle aus jedem Kampf',
    castTip: 'Zieh den Kommandanten auf die Menge, um selbst zu zielen',
    flyerTip: 'Feuer und Blitz treffen Flieger am stärksten, ab Level 10 auch Wind',
    speedTip: 'Hier schon gewonnen: tippe ×1 für 1,5-fache Geschwindigkeit',
  },
  tutorial: {
    step: 'Einführung {n}/{total}',
    skip: 'Überspringen',
    skipSure: 'Sicher? Nochmal tippen',
    summon: 'Tippe auf Brauen für einen neuen Trank',
    merge: 'Zwei gleiche Tränke! Zieh einen auf den anderen, dann mischen sie sich zu einem stärkeren',
    more: 'Noch kein gleiches Paar: Tippe noch einmal auf Brauen',
    upgrade: 'Genug Gold: Tippe auf Aufwerten und lerne eine Fähigkeit',
    pick: 'Wähle eine der drei Fähigkeitskarten. Sie gilt den ganzen Kampf, und wählst du sie erneut, steigt sie auf',
  },
};
