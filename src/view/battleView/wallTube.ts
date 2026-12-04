// The wall's health tube across the field and its three-star mark, drawn again only when the
// wall's health or the mark changes (most frames it does not).

import { Graphics } from 'pixi.js';
import { BALANCE } from '../../sim/types';
import { healthTube } from '../stone';
import { DrawnFrom, bit } from './redraw';
import { starMark } from './starMark';
import { BAR_H, BAR_Y } from './wall';

const F = BALANCE.field;

export class WallTube extends Graphics {
  private readonly from = new DrawnFrom();

  /** The tube with the wall at `frac` of its health, and the three-star mark on it if `star`. */
  show(frac: number, star: boolean): void {
    if (!this.from.changed(frac, bit(star))) return;
    this.clear();
    healthTube(this, F.left, BAR_Y, F.right - F.left, BAR_H, frac);
    if (star) starMark(this, F.left, BAR_Y, F.right - F.left, BAR_H, frac);
  }
}
