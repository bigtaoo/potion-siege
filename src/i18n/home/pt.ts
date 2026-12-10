// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/pt';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Cristais',
  stage: 'Fase {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Torre {n}',
  play: 'Jogar',
  potions: 'Poções',
  workshop: 'Oficina',
  tabs: { potions: 'Poções', workshop: 'Oficina', battle: 'Batalha', codex: 'Códice', shop: 'Loja' },
  start: 'Lutar!',
  lineup: 'Equipe',
  bench: 'Reserva',
  lineupHint: 'Toque numa poção da equipe para trocá-la pela reserva',
  lineupPick: 'Agora toque na poção que vai sair',
  unlockAt: 'Vença a fase {n} para desbloquear',
  unlockFloor: 'Chegue ao andar {n} da torre para desbloquear',
  rust: 'Enferruja máquinas: cada acúmulo dá +{p}% de dano recebido de tudo, até {n} acúmulos',
  soon: 'Em breve',
  damageNow: 'Dano +{p}%',
  heroDamage: 'Dano +{p}% por nível, agora +{n}%',
  heroNext: 'Nv. {n}: dano +{p}%',
  level: 'Nv. {n}',
  levelOf: 'Nv. {n}/{max}',
  noCrystals: 'Cristais insuficientes',
  paceHeld: 'Mais melhorias após a próxima batalha',
  baseCards: 'Cartas iniciais',
  unlockSkill: 'Desbloqueia a carta {name}',
  unlockRecipe: 'Desbloqueia a receita {name}',
  recipeNeeds: 'Exige {with} em campo também',
  perk: {
    fireBurnPlus: 'Queimadura +60% de dano',
    arcaneMarkPlus: 'Marca Arcana +50% de efeito',
    iceFreezePlus: 'Todos os congelamentos duram 50% mais',
    lightningStaticPlus: 'Estática +50% de dano',
    poisonRustPlus: 'Cada acúmulo de ferrugem +50% de efeito',
    windPushPlus: 'Repulsão +50%, o golem de caldeira voa tão longe quanto um soldado de lata',
    ...potions.perk,
  },
  perkLate: { sharp: 'Dano +{p}%', deep: 'Bônus do Nv. 10 +{p}% mais forte', keen: 'Dano +{p}% a mais', aura: 'Todas as poções +{p}% de dano' },
  role: { arcane: 'Alvo único', fire: 'Área', ice: 'Desacelera', lightning: 'Corrente', poison: 'Dano contínuo', wind: 'Empurrão', ...potions.role },
  nextUnlock: 'Nv. {n}: {what}',
  maxed: 'MÁX',
  shop: {
    wall: { name: 'Muralha Grossa', desc: 'PV da muralha +{p}%' },
    startGold: { name: 'Mesada', desc: 'Comece com +{n} de ouro' },
    crystals: { name: 'Peneira Mágica', desc: 'Cristais +{p}% em cada batalha' },
    lab: { name: 'Laboratório', desc: 'Todas as poções +{p}% de dano' },
    now: 'Agora: {text}',
    next: 'Próximo: {text}',
    none: 'sem bônus ainda',
  },
};
