// The bars beside the board when the screen is wider than it: the workshop wall, the board casting
// a shadow on it, and on the wall the skills and damage on the left, the coming waves on the right.

import { Container } from 'pixi.js';
import type { Battle } from '../sim/battle';
import { SideInfo } from '../view/SideInfo';
import { sideBackdrop } from '../view/sideLook';
import type { MenuFit } from '../view/viewport';

export class SideWall {
  readonly wall = new Container();
  readonly side = new SideInfo();
  /** The size the wall was last drawn at. */
  private size = '';

  /** A frame: `boardX` is where the board starts on the page; `board`: the battle board is up;
   *  `menu`: the home screen covers it. */
  update(battle: Battle | null, boardX: number, m: MenuFit, board: boolean, menu: boolean, dt: number): void {
    this.draw(boardX, m, board);
    this.side.update(battle, boardX / m.scale, m, this.wall.visible && !menu, dt);
  }

  private draw(boardX: number, m: MenuFit, board: boolean): void {
    this.wall.visible = board && boardX > 1;
    // the scale and the board's edge too: a window resized at the same shape keeps m.w x m.h
    const size = `${Math.round(m.w)}x${Math.round(m.h)}@${m.scale.toFixed(4)}/${Math.round(boardX)}`;
    if (!this.wall.visible || size === this.size) return;
    this.size = size;
    this.wall.removeChildren().forEach((c) => c.destroy());
    this.wall.scale.set(m.scale);
    this.wall.addChild(sideBackdrop(m.w, m.h, boardX / m.scale));
  }
}
