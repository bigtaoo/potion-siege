// The battle's two big buttons, 强化 and 召唤, in the kit's button states (kit/buttonFace.ts): lit
// and glossy when they can be pressed, darkened with the price in red while the gold is short,
// the locked grey-brown with the wait's bar while a free summon comes or the grid is full. The
// caption goes on top, the price under it beside a coin.

import { Container, Graphics, type Text } from 'pixi.js';
import { drawFace, P, type ButtonState, type FaceKind } from './kit';
import type { ButtonLook } from './summonPrice';
import { label } from './ui';

const RADIUS = 36;
/** The bump a button gives as it lights up: up to this much bigger, settling over BUMP_TIME. */
const BUMP = 0.08;
const BUMP_TIME = 0.16;

export class HudButton extends Container {
  /** The face, first, so a tap on it is a tap on the button. */
  private readonly bg = new Graphics();
  readonly caption: Text;
  readonly price: Text;
  private readonly coin = new Graphics();
  private readonly priceRow = new Container();
  private state: ButtonState = 'ready';
  private progress: number | null = null;
  /** The state and the wait the face was last drawn for. */
  private drawn = '';
  /** Seconds since the button lit up, for its bump. */
  private lit = 99;
  /** The size the words grow to at most on a small board (Hud's boost). */
  private boost = 1;

  constructor(
    readonly w: number,
    readonly h: number,
    private readonly kind: FaceKind,
    onTap: () => void,
    private readonly size = 46,
    onBlocked?: () => void,
  ) {
    super();
    this.caption = label('', size, { stroke: { color: P.line, width: Math.max(4, size / 8) }, lineHeight: size * 1.1 });
    this.price = label('', size, { fill: P.cream, stroke: { color: P.line, width: Math.max(4, size / 8) } });
    this.price.anchor.set(0, 0.5);
    this.coin.circle(0, 0, size * 0.34).fill(P.gold).stroke({ width: 4, color: P.line });
    this.coin.circle(-size * 0.1, -size * 0.1, size * 0.1).fill(P.goldLight);
    this.priceRow.addChild(this.coin, this.price);
    this.addChild(this.bg, this.caption, this.priceRow);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', () => {
      if (this.state === 'ready') onTap();
      else onBlocked?.();
    });
    this.draw();
  }

  /** Where a pointing hand taps it, in its parent's units: on the coin left of the price, so the
   *  hand reaches in from the side and the caption stays to read; the face's lower left when it
   *  has no price. */
  get tapPoint(): { x: number; y: number } {
    // the coin's left rim: the finger slopes up and left from it, clear of the caption even on the
    // wide screen's smaller buttons
    const at = this.priceRow.visible ? { x: this.coin.x - this.size * 0.3, y: this.priceRow.y } : { x: -this.w * 0.25, y: this.h * 0.2 };
    return { x: this.x + at.x * this.scale.x, y: this.y + at.y * this.scale.y };
  }

  /** Whether a tap does anything. */
  get enabled(): boolean {
    return this.state === 'ready';
  }

  /** The words and the state (summonPrice.ts); a price of '' leaves the caption alone in the
   *  middle, and the coin shows beside a price in gold only. Changes nothing when nothing changed. */
  set({ caption, price, state }: ButtonLook): void {
    const words = caption !== this.caption.text || price !== this.price.text;
    if (caption !== this.caption.text) this.caption.text = caption;
    if (price !== this.price.text) this.price.text = price;
    if (state !== this.state) {
      if (state === 'ready') this.lit = 0;
      this.state = state;
      this.cursor = state === 'ready' ? 'pointer' : 'default';
      this.price.style.fill = state === 'poor' ? P.red : P.cream;
      this.caption.style.fill = state === 'ready' || state === 'poor' ? P.gloss : P.cream;
      this.draw();
    }
    if (words) this.lay();
  }

  /** How far a locked button's wait has come, as a bar along its face, or null for none. */
  wait(progress: number | null): void {
    this.progress = progress;
    this.draw();
  }

  /** Grows the words up to `k` while they still fit on the button. */
  legible(k: number): void {
    if (k === this.boost) return;
    this.boost = k;
    this.lay();
  }

  /** The bump as the button lights; `scale` is what the caller wants it at otherwise. */
  update(dt: number, scale: number): void {
    this.lit += dt;
    const p = Math.min(1, this.lit / BUMP_TIME);
    this.scale.set(scale * (1 + BUMP * Math.sin(p * Math.PI)));
  }

  private lay(): void {
    const priced = this.price.text !== '';
    const room = { w: this.w - 40, h: (this.h - 20) * (priced ? 0.52 : 0.9) };
    const c = this.caption;
    c.scale.set(1);
    c.scale.set(Math.min(this.boost, room.w / c.width, room.h / c.height));
    this.priceRow.visible = priced;
    this.coin.visible = /^\d+$/.test(this.price.text);
    if (!priced) {
      c.y = -6;
      return;
    }
    c.y = -this.h * 0.2;
    const coinW = this.coin.visible ? this.size * 0.68 + 10 : 0;
    this.price.scale.set(1);
    this.price.scale.set(Math.min(this.boost, (this.w - 50 - coinW) / this.price.width, ((this.h - 20) * 0.42) / this.price.height));
    const rowW = coinW + this.price.width;
    this.coin.x = -rowW / 2 + this.size * 0.34;
    this.price.x = this.coin.visible ? this.coin.x + this.size * 0.34 + 10 : -rowW / 2;
    this.priceRow.y = this.h * 0.18;
  }

  private draw(): void {
    const wait = this.state === 'locked' && this.progress !== null ? Math.round(this.progress * 60) : '';
    const key = `${this.state} ${wait}`;
    if (key === this.drawn) return;
    this.drawn = key;
    drawFace(this.bg, this.w, this.h, RADIUS, this.kind, this.state, wait === '' ? null : wait / 60);
  }
}
