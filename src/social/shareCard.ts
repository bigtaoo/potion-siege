// The share picture: 1080 x 1350 (a portrait post), the game's name, what the run reached and the
// potions that fought it, drawn by Pixi off screen and read back as a PNG. No code on it: neither
// a friend code nor a challenge (owner's call), so a shared picture never adds anyone.

import { Container, Graphics, type Renderer } from 'pixi.js';
import type { Battle } from '../sim/battle';
import { HERO_KINDS, type HeroKind } from '../sim/types';
import { bottle } from '../view/kit/icons';
import { P } from '../view/kit/palette';
import { label } from '../view/ui';
import { st } from './text';

export const SHARE_W = 1080;
export const SHARE_H = 1350;
/** The most potions shown. */
const SHOWN = 6;

/** What the picture says. */
export interface ShareFacts {
  /** A tower run's wave, or null for a stage. */
  wave: number | null;
  stage: number;
  /** Stars won on the stage (0-3), or null. */
  stars: number | null;
  /** The best tower wave so far, for a tower run. */
  best: number;
  kinds: readonly HeroKind[];
}

/** The facts of `b` (`tower`: an endless run). The potions are those that dealt most, first. */
export function factsOf(b: Battle, tower: boolean, stars: number | null, best: number): ShareFacts {
  const kinds = HERO_KINDS.filter((k) => b.dealt[k] > 0).sort((x, y) => b.dealt[y] - b.dealt[x]).slice(0, SHOWN);
  return { wave: tower ? b.wave : null, stage: b.setup.stage, stars: tower ? null : stars, best, kinds };
}

/** The picture as a display tree (for the tests, and `sharePng`). */
export function shareCard(f: ShareFacts): Container {
  const c = new Container();
  const bg = new Graphics().rect(0, 0, SHARE_W, SHARE_H).fill(0x0e1a2b);
  bg.roundRect(40, 40, SHARE_W - 80, SHARE_H - 80, 48).stroke({ color: P.gold, width: 10 });
  bg.circle(SHARE_W / 2, 700, 360).fill({ color: 0x1b2f45 });
  c.addChild(bg);
  const put = (text: string, size: number, y: number, fill: number = 0xffffff): void => {
    const l = label(text, size, { fill, wordWrap: true, wordWrapWidth: SHARE_W - 160 });
    l.anchor.set(0.5);
    l.position.set(SHARE_W / 2, y);
    c.addChild(l);
  };
  put(st('game'), 96, 190, P.gold);
  put(f.wave !== null ? st('shareWave', { n: f.wave }) : st('shareStage', { n: f.stage }), 110, 400);
  if (f.stars !== null) put('★'.repeat(f.stars) + '☆'.repeat(Math.max(0, 3 - f.stars)), 120, 540, P.gold);
  else if (f.best > 0) put(st('shareBest', { n: f.best }), 60, 540, P.gold);
  const h = f.kinds.length > 3 ? 240 : 300;
  const gap = Math.min(300, (SHARE_W - 200) / Math.max(1, f.kinds.length));
  f.kinds.forEach((kind, i) => {
    const b = bottle(kind, h);
    b.position.set(SHARE_W / 2 + (i - (f.kinds.length - 1) / 2) * gap, 860);
    c.addChild(b);
  });
  return c;
}

/** The picture as PNG bytes; null if the renderer cannot read it back. */
export async function sharePng(renderer: Renderer, f: ShareFacts): Promise<Blob | null> {
  const card = shareCard(f);
  try {
    const canvas = renderer.extract.canvas({ target: card, resolution: 1 }) as HTMLCanvasElement;
    return await new Promise<Blob | null>((done) => (canvas.toBlob ? canvas.toBlob((b) => done(b), 'image/png') : done(null)));
  } catch {
    return null;
  } finally {
    card.destroy({ children: true });
  }
}
