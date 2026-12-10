// The home screen: title, tabs, the potions page with its lineup, levels, perks and roles, and the
// workshop upgrades. Key for key with home/en.ts.
import type { Widen } from '../en';
import type { home as en } from './en';
import { potions } from '../potions/es';

export const home: Widen<typeof en> = {
  title: 'Potion Siege',
  crystals: 'Cristales',
  stage: 'Fase {n}',
  /** A potion the tower opens (S18's batch 2), on its locked card and codex row. */
  floor: 'Torre {n}',
  play: 'Jugar',
  potions: 'Pociones',
  workshop: 'Taller',
  tabs: { potions: 'Pociones', workshop: 'Taller', battle: 'Batalla', codex: 'Códice', shop: 'Tienda' },
  start: '¡A luchar!',
  lineup: 'Formación',
  bench: 'Reserva',
  lineupHint: 'Toca una poción de la formación para cambiarla por la de reserva',
  lineupPick: 'Ahora toca la poción que quieres sacar',
  unlockAt: 'Supera la fase {n} para desbloquear',
  unlockFloor: 'Llega al piso {n} de la torre para desbloquear',
  rust: 'Oxida a las máquinas al golpear: cada capa, +{p}% de daño recibido de todo, hasta {n} capas',
  soon: 'Próximamente',
  damageNow: 'Daño +{p}%',
  heroDamage: 'Daño +{p}% por nivel, ahora +{n}%',
  heroNext: 'Nv. {n}: daño +{p}%',
  level: 'Nv. {n}',
  levelOf: 'Nv. {n}/{max}',
  noCrystals: 'Faltan cristales',
  paceHeld: 'Más mejoras tras la próxima batalla',
  baseCards: 'Cartas iniciales',
  unlockSkill: 'Desbloquea la carta {name}',
  unlockRecipe: 'Desbloquea la receta {name}',
  recipeNeeds: 'Necesita también {with} en la formación',
  perk: {
    fireBurnPlus: 'Quemadura: +60% de daño',
    arcaneMarkPlus: 'Marca arcana: +50% de efecto',
    iceFreezePlus: 'Todas las congelaciones duran un 50% más',
    lightningStaticPlus: 'Estática: +50% de daño',
    poisonRustPlus: 'Cada capa de óxido: +50% de efecto',
    windPushPlus: 'Retroceso +50%: el gólem de caldera vuela tan lejos como un soldado de hojalata',
    ...potions.perk,
  },
  perkLate: { sharp: 'Daño +{p} %', deep: 'Bonus del Nv. 10 +{p} % más fuerte', keen: 'Daño +{p} % más', aura: 'Todas las pociones +{p} % de daño' },
  role: { arcane: 'Un objetivo', fire: 'Área', ice: 'Ralentiza', lightning: 'Cadena', poison: 'Daño continuo', wind: 'Empuje', ...potions.role },
  nextUnlock: 'Nv. {n}: {what}',
  maxed: 'MÁX',
  shop: {
    wall: { name: 'Muralla gruesa', desc: 'PV de la muralla +{p}%' },
    startGold: { name: 'Ahorros', desc: 'Empiezas con +{n} de oro' },
    crystals: { name: 'Criba de cristales', desc: 'Cristales +{p}% en cada batalla' },
    lab: { name: 'Laboratorio', desc: 'Todas las pociones +{p}% de daño' },
    now: 'Ahora: {text}',
    next: 'Siguiente: {text}',
    none: 'aún sin bonus',
  },
};
