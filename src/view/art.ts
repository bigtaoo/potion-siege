// Finished art from public/art/ (WebP, written from the sources in art/web/ by tools/to_webp.py).
// Anything without a texture yet keeps its placeholder shape.

import { Assets, Container, Sprite, Texture } from 'pixi.js';
import { HERO_KINDS, LINEUP, type EnemyKind, type HeroKind } from '../sim/types';
import { SKILL_IDS, skillHeroes, type SkillId } from '../sim/skills';
import { k2Names, K2_SKILL_IDS } from '../sim/kinds2Skills';
import { isLand } from './landView';
import type { PotionLook } from './potion';
import { artLook } from './artLook';
import { loadLaterCuts } from './rig/later';

/** What the first battle shows from its first frame: the field, the commander, the tutorial's
 *  glove, the starting four potions and the first wave's grunts. The first frame waits for these
 *  only (about a sixth of the art). */
/** The hero cards' icons: a lineup hero's (and a recipe of two lineup heroes) can be picked in the
 *  first battle, the rest only once the other potions join. S18's fifteen are named here, not looked
 *  up: whose card each is comes with their chunk (sim/kinds2/cards.ts), after this list is made. */
const K2_ICONS = new Set<SkillId>(K2_SKILL_IDS);
/** Art not painted yet and so not fetched (ref/design/s18-units-batch2.md): batch 2's card icons (a
 *  card shows its potion's bottle meanwhile), and comet's and charm's bottles until the owner has
 *  passed them. */
const NO_ICON = new Set<SkillId>((['amber', 'comet', 'charm'] as const).flatMap(k2Names));
const UNPAINTED: readonly HeroKind[] = ['comet', 'charm'];
const heroIcons = (early: boolean) =>
  [
    ...SKILL_IDS.filter((id) => {
      const { hero, with: other } = skillHeroes(id);
      return !K2_ICONS.has(id) && !!hero && (LINEUP.includes(hero) && (!other || LINEUP.includes(other))) === early;
    }),
    ...(early ? [] : K2_SKILL_IDS.filter((id) => !NO_ICON.has(id))),
  ].map((id) => `icon_${id}`);
/** The potions outside the lineup. */
const LATE_KINDS = HERO_KINDS.filter((k) => !LINEUP.includes(k) && !UNPAINTED.includes(k));
const FIRST = ['bg_field', 'commander', 'tutorial_hand', 'enemy_grunt', ...LINEUP.map((k) => `potion_${k}_body`)];
/** Fetched right after: what the first battle comes to next (the skill cards show the
 *  ultimates and icons, runners and brutes walk in from waves 2 and 4), the grunt walking on a
 *  field turned on its side with the runners and brutes in profile too, and the other potions. */
const SOON = [
  ...LINEUP.map((k) => `potion_${k}_ult`),
  'icon_allDamage',
  'icon_allSpeed',
  'icon_gold',
  'icon_wallRepair',
  'icon_crit',
  ...heroIcons(true),
  'enemy_runner',
  'enemy_brute',
  'enemy_grunt_side',
  'enemy_runner_side',
  'enemy_brute_side',
  ...LATE_KINDS.map((k) => `potion_${k}_body`),
];
/** Then the rest: the later stages' enemies, the bosses (in profile too, but for the tank, already
 *  three-quarter facing left, and the gear king, a cog rolling left face-on) and the other ultimates. */
const LATER = [
  ...LATE_KINDS.map((k) => `potion_${k}_ult`),
  ...heroIcons(false),
  'enemy_flyer',
  'enemy_winder',
  'enemy_flyer_side',
  'enemy_winder_side',
  // the army of chapters 2-5 (sim/army) and the goal stages' cart, top and side, and the beacon
  ...['mole', 'shield', 'mortar', 'egg', 'mite', 'cart'].flatMap((k) => [`enemy_${k}`, `enemy_${k}_side`]),
  'enemy_beacon',
  'enemy_boss',
  'enemy_clock',
  'enemy_tripod',
  'enemy_tripod_bare',
  'enemy_anvil',
  'enemy_gear',
  'enemy_gear_core',
  'enemy_clock_side',
  'enemy_tripod_side',
  'enemy_tripod_bare_side',
  'enemy_anvil_side',
  'enemy_gear_core_side',
];

/** The three in fetch order, for art.test.ts (every file in public/art once). */
export const ART_TIERS = { FIRST, SOON, LATER } as const;

const textures = new Map<string, Texture>();

/** Keeps a loaded texture's GPU copy for the session. Pixi's texture GC unloads an image source
 *  that no frame drew for a minute, and the next frame that draws it uploads it again, mid-battle:
 *  the home screen's potions after a battle, a boss's sheet from one boss wave to the next, a field
 *  on a chapter's second stage. Every file here is held for the whole session anyway (none is ever
 *  freed), so the GC only ever trades the same few MB for a hitch. */
function keep(t: Texture): Texture {
  t.source.autoGarbageCollect = false;
  return t;
}
let first: Promise<void> | undefined;
let rest: Promise<void> | undefined;

function load(files: readonly string[]): Promise<void> {
  const base = import.meta.env.BASE_URL;
  return Promise.all(
    files.map(async (f) => {
      try {
        textures.set(f, keep(await Assets.load<Texture>(`${base}art/${f}.webp`)));
      } catch (err) {
        console.warn(`art: ${f} failed to load, keeping the placeholder`, err);
      }
    }),
  ).then(() => {});
}

/** Fetches the first battle's art and resolves once it is in; anything that fails keeps its
 *  placeholder. A second call gets the first one's promise: a host's entry can start it before
 *  boot() does. Nothing else is fetched meanwhile: on a slow line the rest would share the
 *  bandwidth with this and with Pixi's renderer chunks, and hold the first frame back. */
export function loadArt(): Promise<void> {
  first ??= load(FIRST);
  return first;
}

/** Fetches the art loadArt did not (SOON, then LATER) once the first battle's is in, and
 *  resolves when it is in too (or failed). boot() asks for it once the first frame is on screen;
 *  until then a texture getter can come back empty, as for art that never loaded. The rig cuts of
 *  what that art shows come first (rig/later.ts), so no texture is in before its cut. */
export function restOfArt(): Promise<void> {
  rest ??= loadArt().then(() => loadLaterCuts().then(() => load(SOON).then(() => load(LATER))));
  return rest;
}

/** The small figure a cell shows one to three of, for levels 1-3. */
const FIGURE: Partial<Record<HeroKind, string>> = {};
/** The single big hero of the top level. */
const ULTIMATE: Partial<Record<HeroKind, string>> = Object.fromEntries([...LINEUP, ...LATE_KINDS].map((k) => [k, `potion_${k}_ult`]));

export function figureTexture(kind: HeroKind): Texture | undefined {
  const f = FIGURE[kind];
  return f ? textures.get(f) : undefined;
}

export function ultimateTexture(kind: HeroKind): Texture | undefined {
  const f = ULTIMATE[kind];
  return f ? textures.get(f) : undefined;
}

/** Kinds drawn as living potions at levels 1-3: the bottle art and where its parts are; S18's
 *  come with their chunk (view/kinds2). */
export const POTIONS: Partial<Record<HeroKind, Omit<PotionLook, 'body' | 'kind'> & { file: string }>> = {
  arcane: {
    file: 'potion_arcane_body',
    surface: { x: 0.497, y: 0.28, half: 0.3, on: 'neck' },
    eyes: [[0.336, 0.53], [0.649, 0.53]],
    eyeSize: [0.09, 0.07],
    lid: 0x8a0dd0,
    limb: 0x7a1fc4,
    mark: 'star',
    glow: [0x9b3df0, 0xd9a6ff, 0xffffff],
    neck: [0.5, 0.04],
    size: 0.9,
  },
  fire: {
    file: 'potion_fire_body',
    surface: { x: 0.502, y: 0.396, half: 0.218 },
    eyes: [[0.333, 0.582], [0.674, 0.584]],
    eyeSize: [0.075, 0.072],
    lid: 0xfe9603,
    limb: 0xf26b1d,
    mark: 'flame',
    glow: [0xe8361c, 0xff9a1f, 0xffe25a],
    neck: [0.505, 0.05],
  },
  ice: {
    file: 'potion_ice_body',
    surface: { x: 0.48, y: 0.34, half: 0.16 },
    eyes: [[0.305, 0.543], [0.662, 0.543]],
    eyeSize: [0.065, 0.058],
    lid: 0x11f9f9,
    limb: 0x14bfdc,
    mark: 'frost',
    glow: [0x3fb8e6, 0xa8f4ff, 0xffffff],
    neck: [0.5, 0.05],
  },
  lightning: {
    file: 'potion_lightning_body',
    surface: { x: 0.477, y: 0.24, half: 0.249 },
    eyes: [[0.311, 0.428], [0.672, 0.43]],
    eyeSize: [0.1, 0.12],
    lid: 0xfed501,
    limb: 0xe0a000,
    mark: 'spark',
    glow: [0xf5b800, 0xffe94a, 0xffffff],
    neck: [0.49, 0.03],
    size: 0.82,
  },
  poison: {
    file: 'potion_poison_body',
    surface: { x: 0.486, y: 0.208, half: 0.218 },
    eyes: [[0.288, 0.454], [0.682, 0.454]],
    eyeSize: [0.07, 0.056],
    lid: 0xdffd21,
    limb: 0xc0662c,
    mark: 'acid',
    glow: [0x4fb81c, 0x9cf03a, 0xeaffa0],
    neck: [0.48, 0.03],
  },
  wind: {
    file: 'potion_wind_body',
    eyes: [[0.325, 0.612], [0.699, 0.612]],
    eyeSize: [0.066, 0.06],
    lid: 0xb0f0ea,
    limb: 0x3fb8a8,
    mark: 'wind',
    glow: [0x2fae96, 0x9ff0d8, 0xffffff],
    neck: [0.5, 0.03],
    size: 0.9,
  },
  light: {
    file: 'potion_light_body',
    eyes: [[0.365, 0.518], [0.627, 0.518]],
    eyeSize: [0.045, 0.036],
    lid: 0xfbd602,
    limb: 0xd7a203,
    mark: 'ray',
    glow: [0xf5b800, 0xfff27a, 0xffffff],
    neck: [0.5, 0.03],
    size: 0.9,
  },
  metal: {
    file: 'potion_metal_body',
    eyes: [[0.375, 0.512], [0.625, 0.512]],
    eyeSize: [0.05, 0.048],
    lid: 0xb0b0ae,
    limb: 0x6e7378,
    mark: 'drop',
    glow: [0x8a949c, 0xd8dde2, 0xffffff],
    neck: [0.502, 0.03],
    size: 0.9,
  },
  vine: {
    file: 'potion_vine_body',
    eyes: [[0.374, 0.59], [0.661, 0.592]],
    eyeSize: [0.056, 0.045],
    lid: 0x66c114,
    limb: 0x3d8a12,
    mark: 'sprout',
    glow: [0x2e8b1c, 0x7ed957, 0xdfffa0],
    neck: [0.514, 0.03],
  },
};

/** Each kind's look, made once its art has loaded: asked for by every hero and vial every frame. */
const looks = new Map<HeroKind, PotionLook>();

export function potionLook(kind: HeroKind): PotionLook | undefined {
  const p = POTIONS[kind];
  const body = p && textures.get(p.file);
  if (!p || !body) return undefined;
  let look = looks.get(kind);
  if (look?.body !== body) looks.set(kind, (look = { ...p, body, kind }));
  return look;
}

export function commanderTexture(): Texture | undefined {
  return textures.get('commander');
}

/** The chapter fields past the first, fetched only when a stage of theirs is chosen, so the
 *  first battle waits on none of them. */
const FIELDS = new Set(['bg_snow', 'bg_rail', 'bg_foundry', 'bg_clock']);
const fetching = new Map<string, Promise<Texture | undefined>>();
/** The chapter field last asked for: the one on its way, or the next endless band's fetched
 *  ahead. freeFields() spares it. */
let wanted: string | null = null;

/** Starts fetching a chapter's field; resolves with it, or undefined when it cannot be had. */
export function loadField(key: string): Promise<Texture | undefined> {
  if (FIELDS.has(key)) wanted = key;
  const have = textures.get(key);
  if (have || !FIELDS.has(key)) return Promise.resolve(have);
  let p = fetching.get(key);
  if (!p) {
    p = Assets.load<Texture>(`${import.meta.env.BASE_URL}art/${key}.webp`).then(
      (t) => (textures.set(key, keep(t)), t),
      (err) => (console.warn(`art: ${key} failed to load, keeping the first field`, err), undefined),
    );
    fetching.set(key, p);
  }
  return p;
}

/** Frees the chapter fields past the first that are not in `inUse` (the battle's field sprites)
 *  and not the one last asked for. Each is a full-screen image, a few MB of GPU memory that keep()
 *  holds for the session otherwise; a chapter chosen again fetches its field again (from the HTTP
 *  cache). The first chapter's field stays: it is the stand-in for every other. */
export function freeFields(inUse: readonly Texture[]): void {
  for (const key of FIELDS) {
    const t = textures.get(key);
    if (!t || key === wanted || inUse.includes(t)) continue;
    textures.delete(key);
    fetching.delete(key);
    Assets.unload(`${import.meta.env.BASE_URL}art/${key}.webp`).catch(() => {});
  }
}

/** Chapter field `key` itself, once it has come in (no stand-in for it). */
export function loadedField(key: string): Texture | undefined {
  return textures.get(key);
}

/** The playfield above the wall: the chapter's own once it is in, else the first chapter's. */
export function fieldTexture(key = 'bg_field'): Texture | undefined {
  return textures.get(key) ?? textures.get('bg_field');
}

/** `e`, when given, picks the look of a boss's second state: the tripod without its jar, the
 *  gear king's bare core. On a field turned on its side an enemy walks left in profile, where it
 *  has that art yet. */
export function enemyTexture(kind: EnemyKind, e?: { shieldMax?: number; shield?: number; core?: boolean }): Texture | undefined {
  const look = artLook(kind, e);
  return (isLand() && textures.get(`enemy_${look}_side`)) || textures.get(`enemy_${look}`) || textures.get(`enemy_${kind}`);
}

/** The tutorial's pointing glove, back of the hand, fingertip straight up (see Tutorial.ts). */
export function handTexture(): Texture | undefined {
  return textures.get('tutorial_hand');
}

export function iconTexture(id: SkillId): Texture | undefined {
  return textures.get(`icon_${id}`);
}

/** Sprites reused frame to frame: call begin(), then put() each one to draw, then end(). */
export class SpriteLayer extends Container {
  private used = 0;

  begin(): void {
    this.used = 0;
  }

  /** A sprite standing with its feet at (x, y), `h` design units tall. A rig's part (rig.ts)
   *  moves the anchor and skews the sprite, so every call sets both back. */
  put(tex: Texture, x: number, y: number, h: number): Sprite {
    let s = this.children[this.used] as Sprite | undefined;
    if (!s) {
      s = new Sprite();
      s.anchor.set(0.5, 1);
      this.addChild(s);
    }
    this.used++;
    s.texture = tex;
    s.visible = true;
    s.anchor.set(0.5, 1);
    s.position.set(x, y);
    s.scale.set(h / tex.height);
    s.rotation = 0;
    s.skew.set(0, 0);
    s.alpha = 1;
    s.tint = 0xffffff;
    return s;
  }

  /** Hides the sprites this frame did not put, and lets go of their textures: a look let go of
   *  (enemyLooks.ts) is freed, and a hidden sprite must not hold on to it. */
  end(): void {
    for (let i = this.used; i < this.children.length; i++) {
      const s = this.children[i] as Sprite;
      if (!s.visible) continue;
      s.visible = false;
      s.texture = Texture.EMPTY;
    }
  }
}
