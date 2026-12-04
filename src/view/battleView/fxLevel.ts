// One level of the battle's effects (the ground, over the enemies, over the heroes): a run of
// drawings in the order the effects come. Plain round puffs and square chips go in as sprites of a
// baked disc and of a white square; everything else is drawn into the Graphics between them. So
// the shapes tessellated afresh each frame are only the ones a sprite cannot stand in for, and the
// order of the effects, which shows where they overlap, stays as it was.

import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { fxDisc } from './discTextures';

export class FxLevel extends Container {
  /** The children shown this frame, from the first. */
  private used = 0;
  /** The Graphics the next shapes go into, if the last child shown is one. */
  private open: Graphics | null = null;
  private readonly spareG: Graphics[] = [];
  private readonly spareS: Sprite[] = [];

  /** `texture` gives the baked disc, or null to draw circles instead (as in the tests). */
  constructor(private readonly texture: () => Texture | null = fxDisc) {
    super();
  }

  /** Starts the frame's run over: the next drawing goes first. */
  begin(): void {
    this.used = 0;
    this.open = null;
  }

  /** The Graphics to draw the next shapes into: the open one, or the next child made one. */
  get g(): Graphics {
    if (this.open) return this.open;
    const slot = this.children[this.used];
    let g: Graphics;
    if (slot instanceof Graphics) g = slot.clear();
    else g = this.place(this.spareG.pop()?.clear() ?? new Graphics());
    g.visible = true;
    this.used++;
    return (this.open = g);
  }

  /** A filled disc of radius `r` about (x, y). */
  disc(x: number, y: number, r: number, color: number, alpha: number): void {
    if (r <= 0 || alpha <= 0) return;
    const tex = this.texture();
    if (!tex) {
      this.g.circle(x, y, r).fill({ color, alpha });
      return;
    }
    const s = this.sprite(tex);
    s.position.set(x, y);
    s.scale.set((2 * r) / tex.width);
    s.tint = color;
    s.alpha = alpha;
  }

  /** A filled rectangle `w` by `h` from (x, y). */
  rect(x: number, y: number, w: number, h: number, color: number, alpha: number): void {
    if (alpha <= 0) return;
    const s = this.sprite(Texture.WHITE);
    s.position.set(x + w / 2, y + h / 2);
    s.scale.set(w / Texture.WHITE.width, h / Texture.WHITE.height);
    s.tint = color;
    s.alpha = alpha;
  }

  /** Hides what this frame did not use. */
  end(): void {
    const kids = this.children;
    for (let i = this.used; i < kids.length; i++) kids[i].visible = false;
    this.open = null;
  }

  private sprite(tex: Texture): Sprite {
    this.open = null;
    const slot = this.children[this.used];
    const s = slot instanceof Sprite ? slot : this.place(this.spareS.pop() ?? new Sprite());
    this.used++;
    s.texture = tex;
    s.anchor.set(0.5);
    s.visible = true;
    return s;
  }

  /** Puts `fresh` in the next place, taking out what stood there (a child of the other kind). */
  private place<T extends Graphics | Sprite>(fresh: T): T {
    const old = this.children[this.used];
    if (old) {
      this.removeChildAt(this.used);
      if (old instanceof Graphics) this.spareG.push(old);
      else this.spareS.push(old as Sprite);
    }
    this.addChildAt(fresh, this.used);
    return fresh;
  }
}
