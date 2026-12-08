// The chests of the reward show, drawn in parts so the lid can open: the shop's free chest in
// plain wood, the chapter chest in dark wood and much brass, the star chest in midnight blue
// with a gold star. The same show plays all three. The card chests (cardShow.ts) add a silver
// chest, a gold one and the small leather pouch a won battle gives. Also the light rays behind an
// opening chest and a new potion.

import { Container, Graphics } from 'pixi.js';
import { starShape } from '../kit/stageStars';
import { P } from '../kit/palette';

export type ChestKind = 'free' | 'chapter' | 'star';
/** Every chest's look: the three above and the card chests'. */
export type ChestLook = ChestKind | 'silver' | 'gold' | 'pouch';

const LOOK: Record<ChestLook, { body: number; lid: number; band: number; lock: number }> = {
  free: { body: P.woodLight, lid: 0x9a6a3e, band: P.brass, lock: P.brassLight },
  chapter: { body: P.woodDark, lid: P.wood, band: P.brassLight, lock: 0xfff1a8 },
  star: { body: 0x23306b, lid: 0x34479a, band: P.brass, lock: P.brassLight },
  silver: { body: 0x7d8a99, lid: 0xa9b6c4, band: 0xe4ebf2, lock: 0xffffff },
  gold: { body: 0xc4862a, lid: 0xe8b640, band: 0xfff1a8, lock: 0xffffff },
  pouch: { body: 0x7a4a2a, lid: 0x925c36, band: 0x5a3018, lock: P.brassLight },
};

/** The chest's half width, its body's height and its lid's: in units of the show (scaled up). */
export const CHEST = { w: 150, body: 110, lid: 80 };

export interface ChestParts {
  root: Container;
  /** The body, its top edge at y 0. */
  body: Graphics;
  /** The lid, hinged at its back edge (y 0); turned by scale.y to open. */
  lid: Graphics;
  /** The glow from inside, under the lid; its alpha rises as it opens. */
  glow: Graphics;
}

export function chestParts(kind: ChestLook): ChestParts {
  const k = LOOK[kind];
  const { w, body: bh, lid: lh } = CHEST;
  const root = new Container();
  const shadow = new Graphics().ellipse(0, bh + 8, w * 1.05, 22).fill({ color: P.shade, alpha: 0.45 });
  const body = new Graphics()
    .roundRect(-w, 0, w * 2, bh, 14)
    .fill(k.body)
    .stroke({ width: 8, color: P.line })
    .rect(-w * 0.62, 0, 24, bh)
    .fill(k.band)
    .rect(w * 0.62 - 24, 0, 24, bh)
    .fill(k.band)
    .roundRect(-w, 0, w * 2, bh, 14)
    .stroke({ width: 8, color: P.line });
  body.roundRect(-26, -6, 52, 56, 10).fill(k.lock).stroke({ width: 6, color: P.line });
  body.circle(0, 16, 7).fill(P.line).rect(-3, 16, 6, 18).fill(P.line);
  const glow = new Graphics().ellipse(0, -4, w * 0.9, 34).fill({ color: 0xfff1a8, alpha: 0.95 });
  glow.alpha = 0;
  const lid = new Graphics()
    .roundRect(-w, -lh, w * 2, lh + 12, 36)
    .fill(k.lid)
    .stroke({ width: 8, color: P.line })
    .rect(-w * 0.62, -lh + 4, 24, lh + 6)
    .fill(k.band)
    .rect(w * 0.62 - 24, -lh + 4, 24, lh + 6)
    .fill(k.band)
    .roundRect(-w, -lh, w * 2, lh + 12, 36)
    .stroke({ width: 8, color: P.line });
  if (kind === 'star') starShape(lid, 0, -lh * 0.48, 30, P.brassLight, 6);
  if (kind === 'chapter') lid.circle(0, -lh * 0.5, 16).fill(P.brassLight).stroke({ width: 6, color: P.line });
  root.addChild(shadow, glow, body, lid);
  return { root, body, lid, glow };
}

/** `n` rays of light out to `r` round the origin, each a thin wedge. */
export function rays(n: number, r: number, color = 0xfff1a8): Graphics {
  const g = new Graphics();
  const half = Math.PI / n / 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.poly([0, 0, Math.cos(a - half) * r, Math.sin(a - half) * r, Math.cos(a + half) * r, Math.sin(a + half) * r]).fill({ color, alpha: 0.5 });
  }
  g.circle(0, 0, r * 0.32).fill({ color, alpha: 0.35 });
  return g;
}
