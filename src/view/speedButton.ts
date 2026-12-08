// The battle's speed button under the pause button: a brass medal reading ×1, green ×2 and gold
// ×3 as a tap steps the battle faster (game/battleSpeed.ts).

import { Container } from 'pixi.js';
import { SPEEDS, type Speed } from '../game/battleSpeed';
import { medal, P, tappable } from './kit';
import { label } from './ui';

const FACE: Record<Speed, number | undefined> = { 1: undefined, 2: P.greenOn, 3: P.amber };

export class SpeedButton extends Container {
  private readonly faces = new Map<Speed, Container>();

  constructor(onTap: () => void) {
    super();
    tappable(this, onTap);
    this.label = 'speed';
    for (const s of SPEEDS) {
      const face = new Container();
      face.addChild(medal(44, FACE[s]), label(`×${s}`, 34, { stroke: { color: P.line, width: 6 } }));
      this.faces.set(s, face);
      this.addChild(face);
    }
    this.show(1);
  }

  show(speed: Speed): void {
    for (const [s, face] of this.faces) face.visible = s === speed;
  }
}
