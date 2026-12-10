// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/tr';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Kristaller',
  stage: 'Aşama {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Kule {n}',
  play: 'Oyna',
  potions: 'İksirler',
  workshop: 'Atölye',
  tabs: { potions: 'İksirler', workshop: 'Atölye', battle: 'Savaş', codex: 'Kodeks', shop: 'Dükkân' },
  start: 'Savaş!',
  lineup: 'Kadro',
  bench: 'Yedek',
  lineupHint: 'Yedekle değiştirmek için kadrodaki bir iksire dokun',
  lineupPick: 'Şimdi çıkacak iksire dokun',
  unlockAt: 'Açmak için {n}. aşamayı geç',
  unlockFloor: 'Açmak için kulede {n}. kata ulaş',
  rust: 'Vuruşlar makineleri paslandırır: her katman alınan tüm hasarı +%{p} artırır, en fazla {n} katman',
  soon: 'Çok yakında',
  damageNow: 'Hasar +%{p}',
  heroDamage: 'Seviye başına hasar +%{p}, şu an +%{n}',
  heroNext: 'Sv. {n}: hasar +%{p}',
  level: 'Sv. {n}',
  levelOf: 'Sv. {n}/{max}',
  noCrystals: 'Kristal yetersiz',
  paceHeld: 'Sonraki savaştan sonra yeni yükseltmeler',
  baseCards: 'Başlangıç yetenek kartları',
  unlockSkill: '{name} kartını açar',
  unlockRecipe: '{name} tarifini açar',
  recipeNeeds: 'Sahada şu da gerekli: {with}',
  perk: {
    fireBurnPlus: 'Yanma +%60 hasar',
    arcaneMarkPlus: 'Gizem İşareti +%50 etki',
    iceFreezePlus: 'Tüm donmalar %50 daha uzun sürer',
    lightningStaticPlus: 'Statik +%50 hasar',
    poisonRustPlus: 'Her pas katmanı +%50 etki',
    windPushPlus: 'Geri itme +%50, kazan golemi de teneke asker kadar uzağa uçar',
    ...potions.perk,
  },
  perkLate: { sharp: 'Hasar +%{p}', deep: 'Sv. 10 bonusu %{p} daha güçlü', keen: 'Hasar %{p} daha', aura: 'Her iksire +%{p} hasar' },
  role: { arcane: 'Tek hedef', fire: 'Alan', ice: 'Yavaşlatır', lightning: 'Zincir', poison: 'Zamanla hasar', wind: 'Geri itme', ...potions.role },
  nextUnlock: 'Sv. {n}: {what}',
  maxed: 'MAKS',
  shop: {
    wall: { name: 'Kalın Surlar', desc: 'Sur canı +%{p}' },
    startGold: { name: 'Cep Harçlığı', desc: '+{n} altınla başla' },
    crystals: { name: 'Kristal Eleği', desc: 'Her savaşta kristal +%{p}' },
    lab: { name: 'Simya Lab', desc: 'Tüm iksirler +%{p} hasar' },
    now: 'Şu an: {text}',
    next: 'Sonraki: {text}',
    none: 'henüz bonus yok',
  },
};
