// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Regalo di benvenuto: uno per ogni giorno di gioco, 7 in tutto',
    upgrade: 'Spendi cristalli su una pozione: colpisce più forte',
    toBattle1: 'Prova il livello {n} con le pozioni più forti!',
    toBattle: 'Avanti al livello {n}!',
    login: "Entra ogni giorno: il giorno 7 c'è il premio grande",
    tasks: 'Completa le missioni giornaliere per i cristalli',
    workshop: 'I potenziamenti del laboratorio aiutano ogni pozione',
    codex: 'Gli obiettivi continuano a dare cristalli',
    shop: 'Il negozio regala uno scrigno ogni giorno',
    challenge: 'Sfida giornaliera: regole speciali, premi più ricchi',
    skip: 'Salta',
    upgrade2: 'Potenzia una volta per una nuova abilità',
    stars: "Muro al 50%: 2 stelle, all'80%: 3. Le stelle aprono scrigni",
    pickTip: 'La scelta consigliata è la migliore per le tue pozioni',
    lineup: 'Una nuova pozione: toccala per schierarla',
    chapterChest: 'Capitolo completato: apri il suo forziere',
    starChest: 'Le tue stelle hanno riempito un forziere: aprilo',
    endless: 'La modalità infinita è aperta: quante ondate reggi?',
    hard: 'La modalità difficile è aperta: livelli più duri, più stelle',
    sieve: 'Setaccio Cristalli: più cristalli da ogni battaglia',
    castTip: 'Trascina il comandante sulla folla per mirare tu stesso',
    flyerTip: 'Fuoco e fulmine colpiscono di più i volanti, e il vento dal livello 10',
    speedTip: 'Già vinto qui: tocca ×1 per andare a 1,5×',
  },
  tutorial: {
    step: 'Tutorial {n}/{total}',
    skip: 'Salta',
    skipSure: 'Sicuro? Tocca ancora',
    summon: 'Tocca Evoca per preparare una pozione',
    merge: "Due pozioni uguali! Trascinane una sull'altra per fonderle in una più forte",
    more: 'Ancora nessuna coppia: tocca Evoca per un’altra pozione',
    upgrade: "Hai abbastanza oro: tocca Potenzia per imparare un'abilità",
    pick: "Scegli una delle tre carte abilità. Dura per tutta la battaglia, e se riscegli la stessa abilità sale di livello",
  },
};
