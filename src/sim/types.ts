import balanceJson from './balance.json';
import type { AsJson, BalanceSchema, EnemyStats, NoExtraKeys, Potion2 } from './balanceSchema';
import type { K2State, Kind2 } from './kinds2Hooks';
export type { K2Battle } from './kinds2Hooks';

/** What two potions' elements do when they meet on one enemy (reactions.ts). */
export const REACTION_IDS = ['steam', 'superconduct', 'overload', 'electrolysis', 'combustion', 'firestorm', 'blizzard', 'resonance', 'prism', 'flare', 'magnetize', 'molten', 'spores', 'bramble',
  // the new potions' (sim/kinds2): tide with lightning, ice, vine and stone; stone with fire and wind; umbra with light and poison
  'conduct', 'flashFreeze', 'overgrow', 'mud', 'magma', 'sandstorm', 'eclipse', 'blight',
  // batch 2's: amber with lightning and light, comet with fire and light, charm with umbra and wind
  'static', 'gild', 'meteor', 'constellation', 'heartbreak', 'waltz'] as const;
export type ReactionId = (typeof REACTION_IDS)[number];

export const HERO_KINDS = ['arcane', 'fire', 'ice', 'lightning', 'poison', 'wind', 'light', 'metal', 'vine', 'tide', 'stone', 'umbra',
  'amber', 'comet', 'charm'] as const;
export type HeroKind = (typeof HERO_KINDS)[number];

/** A count per potion kind, all at zero. */
export function zeroByKind(): Record<HeroKind, number> {
  return Object.fromEntries(HERO_KINDS.map((k) => [k, 0])) as Record<HeroKind, number>;
}

/** Whether the ids balance.json names as strings are real: the lineup's and the welcome gift's
 *  potions and the chapters' twists. */
function idsKnown(b: AsJson<BalanceSchema>): b is BalanceSchema {
  const hero = (id: string) => HERO_KINDS.some((k) => k === id);
  const twists = (ids: string[] | undefined) => !ids || ids.every((id) => id in b.twists);
  return b.lineup.every(hero) && hero(b.welcome.potion) && b.chapters.every((c) => Object.values(c.twists).every(twists));
}

// balance.json against its schema (balanceSchema.ts): its shape, with no key the schema lacks,
// when it type-checks, and the ids it names as strings as it loads
const table = balanceJson satisfies AsJson<BalanceSchema> & NoExtraKeys<typeof balanceJson, BalanceSchema>;
if (!idsKnown(table)) throw new Error('balance.json names a potion or a twist that does not exist');

/** The table as the battles read it: the new army's stats are in once its chunk is (sim/army), the
 *  new potions' once theirs is (sim/kinds2; balance.json has only the stage that unlocks them). */
export type Balance = Omit<BalanceSchema, 'enemies' | 'heroes'> & {
  enemies: Record<EnemyKind, EnemyStats>;
  heroes: Omit<BalanceSchema['heroes'], Kind2> & Record<Kind2, Potion2>;
};
export const BALANCE = table as unknown as Balance;

/** The four heroes a new save brings into battle; the player can swap one for another unlocked
 *  potion (MetaSave.lineup), and every summon and merge rolls one of the four. */
export const LINEUP: readonly HeroKind[] = BALANCE.lineup;

export type OfferReason = 'upgrade' | 'ultimate' | 'boss' | 'catalyst';

/** The clockwork army: the first four from stage 1, weakest first, then the two that join on
 *  later stages, then the bosses of the later chapters, then the ones that join in chapters 2-5
 *  (ARMY_KINDS, sim/army). */
export const ENEMY_KINDS = [
  'grunt', 'runner', 'brute', 'boss', 'flyer', 'winder', 'clock', 'tripod', 'anvil', 'gear', 'mole', 'shield', 'mortar', 'egg', 'mite',
] as const;
/** The beacon of a beacon stage (sim/goals) is an enemy to the potions, not one of the army. */
export type EnemyKind = (typeof ENEMY_KINDS)[number] | 'beacon';

/** The kinds whose ways live in the lazy sim/army chunk (armyHooks.ts). */
export const ARMY_KINDS = ['mole', 'shield', 'mortar', 'egg', 'mite', 'beacon'] as const satisfies readonly EnemyKind[];
export type ArmyKind = (typeof ARMY_KINDS)[number];

/** The boss of each chapter of ten stages, in order: the steam tank leads the first. */
export const BOSS_KINDS = ['boss', 'clock', 'tripod', 'anvil', 'gear'] as const satisfies readonly EnemyKind[];
export type BossKind = (typeof BOSS_KINDS)[number];

/** Whether `kind` is one of the chapter bosses: too big to freeze, push or wind back. */
export function isBoss(kind: EnemyKind): kind is BossKind {
  return (BOSS_KINDS as readonly EnemyKind[]).includes(kind);
}

export interface Hero {
  id: number;
  kind: HeroKind;
  /** 1-based level: 1-3 show as that many copies in the cell, 4 is the single ultimate hero. */
  star: number;
  /** Grid slot index (row * cols + col); the bottom row is the wall. */
  slot: number;
  /** Thousandths of a tick until the next shot (attack speed takes off a fraction of a tick). */
  cooldown: number;
  /** Ticks it still stands dazed by an anvil's slam on the wall, not throwing. */
  stunTime?: number;
}

// The battle state is all integers (src/sim/math/fixed.ts): positions, radii and hit points in
// FP units (1000 per world unit or hit point), speeds per tick, times in ticks at TICK_RATE,
// multipliers and chances in permille. The view divides by FP to draw. Events carry world units.


export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  /** Where it was before the last tick, for the view to draw in between. */
  px: number;
  py: number;
  hp: number;
  maxHp: number;
  /** FP per tick. */
  speed: number;
  radius: number;
  /** Permille of its speed while slowTime > 0. */
  slowFactor: number;
  slowTime: number;
  freezeTime: number;
  /** FP hit points a second. */
  poisonDps: number;
  poisonTime: number;
  /** Rust stacks from corrosion hits: each one makes it take more damage from everything. They
   *  all wear off after rustTime without a new corrosion hit. */
  rust: number;
  rustTime: number;
  /** Burning from the fire skill, like poison (FP a second). */
  burnDps: number;
  burnTime: number;
  /** The potion whose fire set the burn going, credited with its damage. */
  burnBy?: HeroKind;
  /** The last fire hit and how long it still counts: a death meanwhile is a death by fire. */
  scorch: number;
  scorchTime: number;
  /** The potion of that fire hit, credited with the chain blast. */
  scorchBy?: HeroKind;
  /** Arcane mark: takes more damage from every source while it lasts. */
  markTime: number;
  /** Frostbite stacks from ice hits; enough of them freeze it. They wear off after chillTime
   *  without a new ice hit. */
  chill: number;
  chillTime: number;
  /** Ticks left of brittleness: whatever froze it (or, on a boss, slowed it in place of a
   *  freeze) leaves it taking skills.brittle more damage from everything. */
  brittleTime: number;
  /** Static from lightning: extra damage the next hit of another potion sets off. */
  charge: number;
  chargeTime: number;
  /** Ticks before a wind hit can knock it back again. */
  pushTime: number;
  /** Ticks left of the frost an ice hit leaves and of the shock a lightning hit leaves: what
   *  another potion's hit reacts with (reactions.ts). Fire's mark is scorchTime, poison's
   *  poisonTime. Absent reads as none. */
  frostTime?: number;
  shockTime?: number;
  /** The light's glare, the quicksilver's magnet and the vine's tangle, as frostTime: the new
   *  potions' elements. A tangle also keeps the vine from rooting it again while it lasts. */
  glareTime?: number;
  magnetTime?: number;
  tangleTime?: number;
  /** The tangle has set off a reaction: it still keeps a new root off, but reacts no more. */
  tangleUsed?: boolean;
  /** Ticks before it can react again. */
  reactTime?: number;
  /** True once it reached the wall and is hitting it. */
  atWall: boolean;
  /** Permille of the usual kill gold (see Spawn.gold). */
  gold: number;
  /** Permille of the usual wall bite, commander charge and on-kill bursts (see Spawn.heft). */
  heft: number;
  /** The gold-trimmed variant of an elite stage (see Spawn.elite). */
  elite?: boolean;
  /** A flyer weaves from side to side about this x, at this point of its swing (brads). */
  x0?: number;
  phase?: number;
  /** A winder's ticks until it next winds back the enemies around it. */
  windTime?: number;
  /** A clock boss's ticks until it next lets mice out of its pendulum door. */
  broodTime?: number;
  /** A tripod's glass bell jar (FP), which takes the hits before it, and its full strength. */
  shield?: number;
  shieldMax?: number;
  /** Ticks until a broken bell jar has grown back. */
  shieldTime?: number;
  /** An anvil's ticks until it next leaps (or, at the wall, slams it), and the ticks left of a
   *  leap under way. */
  hopTime?: number;
  leapTime?: number;
  /** A gear king that lost its iron rim: the crowned core runs on, built differently. */
  core?: boolean;
  /** Ticks it takes no damage while the rim flies apart. */
  guardTime?: number;
  /** One of ARMY_KINDS, or any enemy on a goal stage: its tick goes through the lazy hooks. */
  army?: boolean;
  /** A mole under the road: no shot, blast or chain finds it. */
  under?: boolean;
  /** A shield-bearer's iron shield (FP), which takes the hits before it, and its full strength. */
  plate?: number;
  plateMax?: number;
  /** Biting the escort's cart: as urgent to the potions as one at the wall. */
  bite?: boolean;
  /** The army's own state (sim/army): which step of its ways it is on (the mole's dive, the
   *  mortar's set-up) and the ticks left of it. */
  step?: number;
  timer?: number;
  /** Ticks left of a beacon's spur (sim/goals), its speed up till then. */
  spur?: number;
  /** What the new potions left on it (sim/kinds2): set by their first hit. */
  k2?: K2State;
}

export interface Projectile {
  id: number;
  kind: HeroKind;
  star: number;
  x: number;
  y: number;
  /** Where it was before the last tick, for the view. */
  px: number;
  py: number;
  targetId: number;
  /** Last known target position, so a shot still lands where its target died. */
  tx: number;
  ty: number;
  damage: number;
  /** A bolt split off a kill; it does not split again. */
  split?: boolean;
  /** A lightning shot that also calls down a sky strike where it lands. */
  strike?: boolean;
  /** A wind shot that lands as a gust: a wall of wind across the whole field. */
  gust?: boolean;
  /** A new potion's big throw (sim/kinds2): tide's surge, stone's boulder. */
  k2?: number;
  /** A slow shell (the comet's): this many FP a tick to where it was thrown, not after its target. */
  speed?: number;
}

/** The commander's three spells, cast in turn, each a flask thrown where the player drags it:
 *  a bomb that bursts and knocks back, a frost that freezes, an acid that leaves a pool. */
export type CommanderSkill = 'bomb' | 'frost' | 'acid';

/** Who chose where a cast landed: the player's drag (or click on the road), the player's plain
 *  tap (the thickest crowd), or the commander itself once charged too long. */
export type CastHow = 'drag' | 'tap' | 'auto';

/** The commander's flask in the air: it lands on (x, y) when `time` runs out. `power` is the
 *  bomb's damage or the acid's damage a second (FP), worked out from the board as it is thrown. */
export interface Flask {
  skill: CommanderSkill;
  how: CastHow;
  x: number;
  y: number;
  time: number;
  power: number;
}

/** An acid pool on the road: what walks in it takes `perTick` and is slowed, until `time` runs out. */
export interface Pool {
  x: number;
  y: number;
  time: number;
  perTick: number;
}

/** One enemy a landed flask burst on, in field pixels: where, what it took, whether it fell. */
export interface FlaskHit {
  x: number;
  y: number;
  damage: number;
  killed: boolean;
}

/** A whirlwind left where a wind shot killed (the vortex skill): it pulls the enemies around it
 *  in until it dies down. */
export interface Vortex {
  x: number;
  y: number;
  time: number;
}

/** What the view needs to know happened this step, beyond the plain state. */
export type BattleEvent =
  | { type: 'hit'; kind: HeroKind; x: number; y: number; radius: number }
  | { type: 'chain'; points: { x: number; y: number }[] }
  | { type: 'kill'; kind: EnemyKind; x: number; y: number; gold: number; boss: boolean }
  /** A hero in this slot just threw. */
  | { type: 'shot'; slot: number; projectile: number }
  | { type: 'summon'; slot: number }
  | { type: 'merge'; slot: number; star: number; kind: HeroKind }
  /** The commander cast a spell: its flask thrown at (x, y). */
  | { type: 'cast'; skill: CommanderSkill; how: CastHow; x: number; y: number; flight: number }
  /** The commander's flask landed on (x, y) and caught `hits` within `radius`. */
  | { type: 'flask'; skill: CommanderSkill; how: CastHow; x: number; y: number; radius: number; hits: FlaskHit[] }
  /** Enough summons for the commander to build a new cell onto the wall. */
  | { type: 'cellOpen'; slot: number; last: boolean }
  | { type: 'wave'; wave: number; boss: boolean }
  /** A skill offer opened: bought with gold, or the bonus for making an ultimate hero. */
  | { type: 'offer'; reason: OfferReason }
  | { type: 'wallHit' }
  /** A winder wound back the enemies within `radius`: healed, thawed and sped up again. */
  | { type: 'rewind'; x: number; y: number; radius: number }
  /** The clock boss let clockwork mice out of its pendulum door. */
  | { type: 'brood'; x: number; y: number }
  /** A tripod's bell jar shattered (up false) or grew back (up true). */
  | { type: 'jar'; x: number; y: number; up: boolean }
  /** An anvil sprang forward. */
  | { type: 'leap'; x: number; y: number }
  /** An anvil slammed the wall, dazing the potions in these slots. */
  | { type: 'slam'; x: number; y: number; slots: number[] }
  /** A gear king's iron rim flew apart, leaving the crowned core. */
  | { type: 'crack'; x: number; y: number }
  /** A wind gust swept the field `depth` deep either side of y. */
  | { type: 'gust'; x: number; y: number; depth: number }
  /** A light beam ran from (x1, y1) on to (x2, y2). */
  | { type: 'beam'; x1: number; y1: number; x2: number; y2: number }
  /** Two potions' elements met on an enemy at (x, y): a reaction reaching `radius` (0: only it). */
  | { type: 'reaction'; id: ReactionId; x: number; y: number; radius: number }
  /** The umbra finished off a weak one (sim/kinds2). */
  | { type: 'reap'; x: number; y: number }
  /** A wind hit knocked an enemy back from (x, y). */
  | { type: 'push'; x: number; y: number; id: number }
  /** A mole dug in (down) or came up (up false) at (x, y). */
  | { type: 'dig'; x: number; y: number; down: boolean }
  /** A shield-bearer's shield broke and fell at (x, y). */
  | { type: 'plate'; x: number; y: number }
  /** A mortar fired from (x, y) at (tx, ty) on the wall; the shell lands `flight` ticks later. */
  | { type: 'shell'; x: number; y: number; tx: number; ty: number; flight: number }
  /** A mortar's shell came down on the wall at (x, y). */
  | { type: 'blast'; x: number; y: number }
  /** An egg cracked at (x, y), letting out its mites. */
  | { type: 'split'; x: number; y: number }
  /** The beacon spurred the enemies within `radius` of (x, y). */
  | { type: 'pulse'; x: number; y: number; radius: number }
  /** A goal stage's end: the enemies left on the field fell apart (escort, hold, beacon). */
  | { type: 'crumble'; at: { x: number; y: number }[] }
  | { type: 'end'; won: boolean };
