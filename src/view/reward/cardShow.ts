// The card chest show (sim/chests.ts opens the chests, this shows what came out): the page dims,
// the chest drops in, shakes and flies open, and the cards it held pop up under it one potion
// at a time, each a card in its rarity's colour with the bottle and "×n" on it; the shards from
// cards past a pile's cap, if any, under them. Every chest opened at once shows as one: the
// biggest chest, all their cards. A lazy chunk, loaded by the screens that open chests. Calm: no
// drop, shake or pop; it fades in, opens, and fades out.

import '../../i18n/cardsText';
import { Container, Graphics, type Text } from 'pixi.js';
import { t } from '../../i18n';
import { RARITIES, RARITY, type Rarity } from '../../sim/cards';
import type { ChestId } from '../../sim/cardSave';
import type { ChestOpen } from '../../sim/chests';
import { HERO_KINDS, type HeroKind } from '../../sim/types';
import { bottle } from '../kit/icons';
import { P } from '../kit/palette';
import { RARITY_COLOR } from '../home/cardBar';
import { label } from '../ui';
import { CHEST, chestParts, rays, type ChestLook, type ChestParts } from './chestArt';
import { backOut, easeOut, Show, span } from './show';

/** The beats, in seconds: drop, shake, lid, the cards from `cards` one `step` apart, fade. */
export const CARD_BEATS = { drop: 0.26, shake: [0.28, 0.66], open: [0.66, 0.82], cards: 0.8, step: 0.08, fade: [2.1, 2.4] } as const;
export const CARD_CALM = { in: 0.2, open: [0.24, 0.36], fade: [1.6, 1.9] } as const;

/** Each chest's look in the show: the shop's and the chapter's chests, or colours of its own
 *  (kept here, out of the main chunk with this show). */
export const CHEST_LOOK: Record<ChestId, ChestLook> = {
  pouch: { body: 0x7a4a2a, lid: 0x925c36, band: 0x5a3018, lock: P.brassLight },
  wood: 'free',
  silver: { body: 0x7d8a99, lid: 0xa9b6c4, band: 0xe4ebf2, lock: 0xffffff },
  gold: { body: 0xc4862a, lid: 0xe8b640, band: 0xfff1a8, lock: 0xffffff },
  chapter: 'chapter',
  starter: 'free',
};

/** What a row of chests opened at once gave, as one: the biggest chest, every potion's cards
 *  (those turned to shards too) in rarest-first order, and the shards. */
export interface CardHaul {
  id: ChestId;
  cards: { kind: HeroKind; n: number }[];
  shards: number;
}

const SIZE_ORDER: readonly ChestId[] = ['pouch', 'starter', 'wood', 'silver', 'gold', 'chapter'];

export function haulOf(opens: readonly ChestOpen[]): CardHaul {
  let id: ChestId = 'pouch';
  let shards = 0;
  const n = new Map<HeroKind, number>();
  for (const o of opens) {
    if (SIZE_ORDER.indexOf(o.id) > SIZE_ORDER.indexOf(id)) id = o.id;
    shards += o.shards;
    for (const k of HERO_KINDS) if (o.cards[k] + o.burst[k] > 0) n.set(k, (n.get(k) ?? 0) + o.cards[k] + o.burst[k]);
  }
  const rank = (k: HeroKind) => RARITIES.indexOf(RARITY[k]);
  const cards = [...n].map(([kind, c]) => ({ kind, n: c })).sort((a, b) => rank(b.kind) - rank(a.kind) || b.n - a.n);
  return { id, cards, shards };
}

/** A card tile's size, in the show's units. */
const TILE = { w: 170, h: 230 };
/** Most tiles in a row. */
const ROW = 5;

export class CardShow extends Show {
  readonly blocking = true;
  readonly length: number;
  private readonly shade = new Graphics();
  private readonly glory = rays(16, 480);
  private readonly flash = new Graphics();
  private readonly chest: ChestParts;
  private readonly stage = new Container();
  private readonly title: Text;
  private readonly tiles: Container[] = [];
  private readonly shardText: Text | null;
  private readonly hint: Text;

  constructor(
    readonly haul: CardHaul,
    private readonly calm: boolean,
  ) {
    super();
    this.label = 'cardShow';
    this.chest = chestParts(CHEST_LOOK[haul.id]);
    if (haul.id === 'pouch') this.chest.root.scale.set(0.7);
    this.title = label(t(`cards.chest.${haul.id}`), 72, { fill: P.brassLight, wordWrap: true, wordWrapWidth: 900 });
    this.title.label = 'cardTitle';
    this.hint = label(t('reveal.skip'), 34, { fill: P.soft });
    this.flash.circle(0, 0, 200).fill({ color: 0xffffff, alpha: 0.9 });
    this.stage.addChild(this.glory, this.chest.root, this.flash, this.title);
    haul.cards.forEach((c, i) => {
      const tile = cardTile(c.kind, c.n);
      const row = Math.floor(i / ROW);
      const inRow = Math.min(ROW, haul.cards.length - row * ROW);
      tile.position.set((i % ROW - (inRow - 1) / 2) * (TILE.w + 20), CHEST.body + 200 + row * (TILE.h + 24));
      this.tiles.push(tile);
      this.stage.addChild(tile);
    });
    const rows = Math.ceil(haul.cards.length / ROW);
    this.shardText = haul.shards > 0 ? label(t('cards.gotShards', { n: haul.shards }), 56, { fill: P.cream }) : null;
    if (this.shardText) {
      this.shardText.y = CHEST.body + 200 + rows * (TILE.h + 24) - 40;
      this.stage.addChild(this.shardText);
    }
    this.addChild(this.shade, this.stage, this.hint);
    this.length = calm ? CARD_CALM.fade[1] : CARD_BEATS.fade[1];
    const best = haul.cards.length ? RARITY[haul.cards[0].kind] : 'common';
    this.cues = calm
      ? [{ at: CARD_CALM.open[0], cue: 'chestOpen' }]
      : [
          { at: CARD_BEATS.shake[0], cue: 'chestShake' },
          { at: CARD_BEATS.open[0], cue: 'chestOpen' },
          { at: CARD_BEATS.cards, cue: rare(best) ? 'unlock' : 'count' },
        ];
    this.layout(1080, 1920);
    this.draw(0);
  }

  override layout(w: number, h: number): void {
    this.shade.clear().rect(0, 0, w, h).fill(P.shade);
    const rows = Math.max(1, Math.ceil(this.haul.cards.length / ROW));
    // the chest and its cards as one block, scaled to the page and a little above its middle
    const tall = CHEST.lid + 200 + CHEST.body + 200 + rows * (TILE.h + 24) + 60;
    const s = Math.min(1.3, (w * 0.9) / (ROW * (TILE.w + 20)), (h * 0.8) / tall);
    this.stage.scale.set(s);
    this.stage.position.set(w / 2, h * 0.48 - (tall / 2 - CHEST.lid - 200) * s);
    this.title.position.set(0, -CHEST.lid - 120 - this.title.getLocalBounds().height / 2);
    this.hint.position.set(w / 2, Math.min(h - 60, this.stage.y + s * (tall - CHEST.lid - 200) + 30));
  }

  protected draw(time: number): void {
    const calm = this.calm;
    const out = 1 - span(time, calm ? CARD_CALM.fade[0] : CARD_BEATS.fade[0], this.length);
    const into = easeOut(span(time, 0, calm ? CARD_CALM.in : 0.2));
    this.shade.alpha = 0.7 * into * out;
    this.stage.alpha = calm ? into * out : out;
    this.hint.alpha = 0.8 * into * out;
    const root = this.chest.root;
    if (!calm) {
      root.y = -420 * (1 - backOut(span(time, 0, CARD_BEATS.drop)));
      const [s0, s1] = CARD_BEATS.shake;
      const shaking = time >= s0 && time < s1 ? span(time, s0, s1) : 0;
      root.rotation = Math.sin(time * 46) * 0.07 * shaking;
      root.x = Math.sin(time * 61) * 9 * shaking;
    }
    const [o0, o1] = calm ? CARD_CALM.open : CARD_BEATS.open;
    const open = easeOut(span(time, o0, o1));
    this.chest.lid.scale.y = 1 - 0.7 * open;
    this.chest.lid.y = -26 * open;
    this.chest.glow.alpha = open;
    this.glory.alpha = 0.8 * open;
    this.glory.rotation = calm ? 0 : time * 0.6;
    const flash = calm ? 0 : span(time, o0, o0 + 0.3);
    this.flash.alpha = flash > 0 && flash < 1 ? 1 - flash : 0;
    this.flash.scale.set(0.4 + 1.6 * flash);
    this.title.alpha = calm ? 1 : easeOut(span(time, 0.1, 0.35));
    // the cards pop up one after another; calm, all at once with the lid
    this.tiles.forEach((tile, i) => {
      const at = calm ? o1 : CARD_BEATS.cards + i * CARD_BEATS.step;
      const p = span(time, at, at + 0.24);
      tile.visible = time >= at;
      tile.scale.set(calm ? 1 : 0.3 + 0.7 * backOut(p));
    });
    if (this.shardText) {
      const at = calm ? o1 : CARD_BEATS.cards + this.tiles.length * CARD_BEATS.step;
      this.shardText.alpha = easeOut(span(time, at, at + 0.25));
    }
  }
}

const rare = (r: Rarity): boolean => r === 'epic' || r === 'legendary';

/** One potion's cards from the chest: a card in its rarity's colour, the bottle, "×n". */
function cardTile(kind: HeroKind, n: number): Container {
  const c = new Container();
  c.label = `card_${kind}`;
  const r = RARITY[kind];
  const color = RARITY_COLOR[r];
  if (rare(r)) c.addChild(new Graphics().roundRect(-TILE.w / 2 - 12, -TILE.h / 2 - 12, TILE.w + 24, TILE.h + 24, 30).fill({ color, alpha: 0.45 }));
  c.addChild(
    new Graphics()
      .roundRect(-TILE.w / 2, -TILE.h / 2, TILE.w, TILE.h, 22)
      .fill(color)
      .stroke({ width: 7, color: P.line })
      .roundRect(-TILE.w / 2 + 12, -TILE.h / 2 + 12, TILE.w - 24, TILE.h - 80, 14)
      .fill({ color: P.cream, alpha: 0.9 }),
  );
  const b = bottle(kind, 130);
  b.y = -TILE.h / 2 + 12 + (TILE.h - 80) / 2;
  const count = label(`×${n}`, 48, { stroke: { color: P.line, width: 8 } });
  count.y = TILE.h / 2 - 36;
  c.addChild(b, count);
  return c;
}
