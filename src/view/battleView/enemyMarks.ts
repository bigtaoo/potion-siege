// What every drawn enemy carries besides its art: the shadow at its feet and its HP bars. They
// are sprites reused frame to frame (a baked disc, stretched into the ellipse, and white bars,
// tinted), not Graphics: with a hundred grunts on the road, rebuilding those shapes every frame
// was the biggest single cost of a battle frame. The rare extras (an elite's ring) stay Graphics
// (shapes.ts). A bar shows only for a while after a hit, thin and brass-rimmed; an elite's is
// thicker, and a boss's hangs at the top of the screen instead (bannerStage.ts).

import { Container, Sprite, Texture } from 'pixi.js';
import { isBoss, type Enemy, type EnemyKind } from '../../sim/types';
import { P } from '../kit/palette';
import { aside } from '../landView';
import { ENEMY_ART, artBarTop, enemyBarBox } from '../shapes';
import { COLORS } from '../ui';
import { trims } from './impactTier';

/** The ground shadow (visual plan 1.1): a warm dark ellipse `wide` of the figure's drawn width,
 *  `flat` as tall as it is wide, set down and to the right of its feet by `off` of that width (the
 *  light comes from the top left). A flyer's is smaller and fainter, cast from up in the air:
 *  `shrink` and the alpha down to `faint` at half its height off the ground. */
export const SHADOW = { wide: 0.7, flat: 0.22, off: 0.06, tint: 0x1a120c, alpha: 0.28, faint: 0.12, shrink: 0.4 };

/** Seconds a bar stays after the enemy's last hit, and its fade out after that. */
export const BAR_SHOWN = 1.5;
export const BAR_FADE = 0.3;
/** A bar's height and its brass rim, an elite's thicker; the jar bar's colour. */
interface BarLook {
  h: number;
  rim: number;
  rimColor: number;
}
export const BAR: BarLook = { h: 6, rim: 2, rimColor: P.brassDark };
export const ELITE_BAR: BarLook = { h: 9, rim: 3, rimColor: P.brassLight };
const JAR = 0x8fe6f0;
/** The HP fill's lit top (the light comes from the top left). */
const HP_LIT = 0xff8a7a;
/** The HP just lost, draining behind the red. */
const TRAIL = P.cream;

/** What the marks remember of an enemy between frames: its HP and jar as last drawn, when it was
 *  last hurt, where it stood, its kind and whether it is an elite. */
interface Seen {
  kind: EnemyKind;
  hp: number;
  shield: number;
  at: number;
  frame: number;
  x: number;
  y: number;
  elite: boolean;
}

/** A white disc, stretched and tinted into each shadow. Made on first use. */
let disc: Texture | undefined;

function discTexture(): Texture {
  if (disc) return disc;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return (disc = Texture.WHITE);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
  ctx.fill();
  return (disc = Texture.from(c));
}

/** Sprites of one texture handed out in order each frame; the unused ones are hidden. */
class Pool extends Container {
  private used = 0;

  constructor(private readonly tex: () => Texture, private readonly anchor: number) {
    super();
  }

  begin(): void {
    this.used = 0;
  }

  /** A sprite covering `w` x `h` at (x, y): its centre (anchor 0.5) or its top left (0). */
  put(x: number, y: number, w: number, h: number, tint: number, alpha = 1): Sprite {
    let s = this.children[this.used] as Sprite | undefined;
    if (!s) {
      s = new Sprite(this.tex());
      s.anchor.set(this.anchor);
      this.addChild(s);
    }
    this.used++;
    s.visible = true;
    s.position.set(x, y);
    s.setSize(w, h);
    s.tint = tint;
    s.alpha = alpha;
    return s;
  }

  end(): void {
    for (let i = this.used; i < this.children.length; i++) this.children[i].visible = false;
  }
}

export class EnemyMarks {
  /** Goes under the enemies' art. */
  readonly shadows = new Pool(discTexture, 0.5);
  /** Goes over the enemies' art. */
  readonly bars = new Pool(() => Texture.WHITE, 0);
  /** The view's clock (seconds), set by the view before each frame. */
  now = 0;
  /** The boss drawn this frame, and the HP its bar still shows behind the red; its bar is drawn
   *  at the top of the screen (bannerStage.ts). */
  boss: Enemy | null = null;
  bossTrail = 0;
  private frame = 0;
  private readonly seen = new Map<number, Seen>();

  begin(): void {
    this.frame++;
    this.boss = null;
    this.shadows.begin();
    this.bars.begin();
  }

  /** The shadow at its feet (SHADOW). `aspect`: its art's width over its height. */
  shadow(e: Enemy, aspect: number): void {
    const r = e.radius;
    const width = r * ENEMY_ART.height * aspect;
    // how high it flies, as a share of half its height: 0 on the ground
    const up = e.kind === 'flyer' ? Math.min(1, (2 * ENEMY_ART.lift) / ENEMY_ART.height) : 0;
    const w = width * SHADOW.wide * (1 - SHADOW.shrink * up);
    const off = width * SHADOW.off;
    const p = aside(e.x, e.y, off, r * ENEMY_ART.feet + off);
    this.shadows.put(p.x, p.y, w, w * SHADOW.flat, SHADOW.tint, SHADOW.alpha - (SHADOW.alpha - SHADOW.faint) * up);
  }

  /** The HP bar over an enemy's art (and the tripod's jar bar over that) for BAR_SHOWN seconds
   *  after a hit, then fading. `trail`: the hit points the bar still shows behind the red,
   *  draining after a hit. A boss's goes to the top of the screen instead. */
  hp(e: Enemy, trail = e.hp): void {
    const shield = e.shield ?? 0;
    let s = this.seen.get(e.id);
    // first seen full: one that walks in hurt shows its bar at once
    if (!s) this.seen.set(e.id, (s = { hp: e.maxHp, shield: e.shieldMax ?? 0, at: -99, frame: 0, x: 0, y: 0, kind: e.kind, elite: false }));
    if (e.hp < s.hp || shield < s.shield) s.at = this.now;
    s.hp = e.hp;
    s.shield = shield;
    s.frame = this.frame;
    s.x = e.x;
    s.y = e.y;
    s.elite = !!e.elite;
    if (isBoss(e.kind)) {
      this.boss = e;
      this.bossTrail = trail;
      return;
    }
    const ago = this.now - s.at;
    if (ago > BAR_SHOWN + BAR_FADE) return;
    const alpha = ago <= BAR_SHOWN ? 1 : 1 - (ago - BAR_SHOWN) / BAR_FADE;
    const look = e.elite ? ELITE_BAR : BAR;
    const { x, w, top } = enemyBarBox(e, artBarTop(e));
    // the bars' left, as an offset from the enemy on the screen
    const dx = x - w / 2 - e.x;
    const y = top + 10 - look.h;
    this.bar(e, dx, y, w, look, e.hp / e.maxHp, Math.min(e.maxHp, trail) / e.maxHp, COLORS.hp, alpha);
    if (e.shieldMax) this.bar(e, dx, y - look.h - look.rim * 2 - 2, w, look, shield / e.shieldMax, 0, JAR, alpha);
  }

  /** Whether the `kind` that just died at (x, y) was an elite: the nearest one of that kind drawn
   *  lately and no longer among `living`, within `r`. It is forgotten then, so it is not found
   *  twice. Only enemies drawn in their art are seen: one without art reads as plain. */
  diedElite(kind: EnemyKind, x: number, y: number, living: readonly Enemy[], r = 120): boolean {
    let best = -1;
    let near = r * r;
    for (const [id, s] of this.seen) {
      if (s.kind !== kind) continue;
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < near && !living.some((e) => e.id === id && e.hp > 0)) {
        near = d;
        best = id;
      }
    }
    const s = this.seen.get(best);
    this.seen.delete(best);
    return !!s?.elite;
  }

  /** One rimmed bar `w` wide with its top left (dx, y) off the enemy on the screen, filled to
   *  `frac` in `fill`, with the trail to `trail` behind it. The rim and the lit top only where the
   *  quality level draws trims (impactTier.ts): a horde of hurt grunts costs three sprites a bar
   *  instead of five on a phone that has stepped down. */
  private bar(e: Enemy, dx: number, y: number, w: number, look: BarLook, frac: number, trail: number, fill: number, alpha: number): void {
    const { h, rim } = look;
    const trim = trims();
    if (trim) {
      const r = aside(e.x, e.y, dx - rim, y - rim - e.y);
      this.bars.put(r.x, r.y, w + rim * 2, h + rim * 2, look.rimColor, alpha);
    }
    const { x: bx, y: by } = aside(e.x, e.y, dx, y - e.y);
    this.bars.put(bx, by, w, h, P.line, alpha);
    if (trail > frac) this.bars.put(bx, by, w * trail, h, TRAIL, alpha);
    const f = w * Math.max(0, frac);
    this.bars.put(bx, by, f, h, fill, alpha);
    if (trim && fill === COLORS.hp) this.bars.put(bx, by, f, Math.ceil(h / 3), HP_LIT, alpha);
  }

  end(): void {
    this.shadows.end();
    this.bars.end();
    for (const [id, s] of this.seen) if (s.frame !== this.frame) this.seen.delete(id);
  }
}
