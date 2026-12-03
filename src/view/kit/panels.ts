// The surfaces of the workshop menus: the wall behind them, walnut and cream boards in brass
// frames, insets, tiles, cards, name plates and the round brass medallion.

import { Container, Graphics } from 'pixi.js';
import { label } from '../ui';
import { LIGHT, P } from './palette';
import { fit } from './text';
import { walnut } from './materials';

/** The workshop wall behind the menus (and beside the battle on a wide screen): pale planks,
 *  lit warm in the middle. */
export function workshopWall(w: number, h: number): Graphics {
  const g = new Graphics().rect(0, 0, w, h).fill(LIGHT.wall);
  for (let x = 0, i = 0; x < w; x += 150, i++) {
    g.rect(x, 0, 150, h).fill(i % 2 ? LIGHT.wall : LIGHT.wallAlt);
    g.rect(x, 0, 5, h).fill(LIGHT.wallSeam);
  }
  for (let i = 6; i > 0; i--) g.ellipse(w / 2, h * 0.45, w * 0.1 * i, h * 0.08 * i).fill({ color: P.cream, alpha: 0.06 });
  return g;
}

/** The brass frame both boards share, `w`×`h` centred on its position (plan A.4): a soft shadow
 *  cast down and to the right, a bevelled brass rim lit along its top and left and shaded along
 *  its bottom, and the face's rect inside it (where the board's own face goes). */
function boardFrame(g: Graphics, w: number, h: number): { x: number; y: number; w: number; h: number } {
  const x = -w / 2;
  const y = -h / 2;
  // the shadow: a few see-through layers, softer the further they fall, down and a little right
  // (inside the board's old footprint, so nothing laid out round a panel moves)
  for (let i = 0; i < 3; i++) g.roundRect(x + 2 + i * 3, y + 6 + i * 3, w - 2 - i * 3, h, 40).fill({ color: P.shade, alpha: 0.24 - i * 0.06 });
  g.roundRect(x, y, w, h, 40).fill(P.brassDark).stroke({ width: 6, color: P.line });
  g.roundRect(x + 6, y + 6, w - 12, h - 18, 34).fill(P.brass);
  // the light along the top and down the left side, from the upper left
  g.roundRect(x + 20, y + 10, w - 40, 8, 4).fill({ color: P.brassLight, alpha: 0.85 });
  g.roundRect(x + 9, y + 34, 6, h - 80, 3).fill({ color: P.brassLight, alpha: 0.5 });
  return { x: x + 22, y: y + 24, w: w - 44, h: h - 46 };
}

/** A brass rivet in each corner of a `w`×`h` board, lit on its upper left. */
function rivets(g: Graphics, w: number, h: number): void {
  const x = -w / 2;
  const y = -h / 2;
  for (const [rx, ry] of [[x + 22, y + 22], [x + w - 22, y + 22], [x + 22, y + h - 26], [x + w - 22, y + h - 26]]) {
    g.circle(rx, ry, 10).fill(P.brassDark).stroke({ width: 4, color: P.line });
    g.circle(rx - 2, ry - 2, 6).fill(P.brassLight);
  }
}

/** A walnut board in a brass frame with a rivet in each corner, centred on its position. */
export function woodPanel(w: number, h: number): Graphics {
  const g = new Graphics();
  const f = boardFrame(g, w, h);
  walnut(g, f.x, f.y, f.w, f.h, 24);
  g.roundRect(f.x, f.y, f.w, f.h, 24).stroke({ width: 4, color: P.line });
  // the frame's shadow inside it, along the top and the left
  g.roundRect(f.x + 2, f.y + 2, f.w - 4, 18, 8).fill({ color: P.shade, alpha: 0.35 });
  g.roundRect(f.x + 2, f.y + 10, 10, f.h - 20, 5).fill({ color: P.shade, alpha: 0.2 });
  for (let py = f.y + 106; py < f.y + f.h - 36; py += 110) g.rect(f.x + 8, py, f.w - 16, 4).fill({ color: P.woodDark, alpha: 0.55 });
  rivets(g, w, h);
  return g;
}

/** A cream board in a brass frame with a rivet in each corner, centred on its position: the
 *  light panel for content in dark ink. */
export function lightPanel(w: number, h: number): Graphics {
  const g = new Graphics();
  const f = boardFrame(g, w, h);
  g.roundRect(f.x, f.y, f.w, f.h, 24).fill(LIGHT.face).stroke({ width: 4, color: LIGHT.edge });
  // the frame's shadow on the page along the top and the left; the page warmer toward its foot
  g.roundRect(f.x + 2, f.y + 2, f.w - 4, 14, 8).fill({ color: P.shade, alpha: 0.1 });
  g.roundRect(f.x + 2, f.y + 8, 8, f.h - 16, 4).fill({ color: P.shade, alpha: 0.06 });
  g.roundRect(f.x + 4, f.y + f.h - 40, f.w - 8, 36, 20).fill({ color: LIGHT.seam, alpha: 0.6 });
  // a soft line inside the edge, like a page in a book
  g.roundRect(f.x + 16, f.y + 16, f.w - 32, f.h - 32, 16).stroke({ width: 3, color: LIGHT.seam });
  rivets(g, w, h);
  return g;
}

/** A sunken greige field on the light board, centred across and from `y` down. */
export function inset(w: number, h: number, y = -h / 2, r = 28): Graphics {
  return new Graphics().roundRect(-w / 2, y, w, h, r).fill(LIGHT.inset).stroke({ width: 4, color: LIGHT.insetEdge });
}

/** A raised tile on the light board, with a darker lip along the bottom, centred on its position. */
export function lightTile(w: number, h: number, r = 24): Graphics {
  const x = -w / 2;
  const y = -h / 2;
  return new Graphics()
    .roundRect(x, y + 6, w, h, r)
    .fill({ color: P.line, alpha: 0.18 })
    .roundRect(x, y, w, h, r)
    .fill(LIGHT.tileLip)
    .roundRect(x, y, w, h - 8, r)
    .fill(LIGHT.tile)
    .roundRect(x, y, w, h, r)
    .stroke({ width: 4, color: LIGHT.insetEdge });
}

/** A cream card with a darker lip along the bottom, centred on its position. */
export function paperCard(w: number, h: number, r = 26): Graphics {
  const x = -w / 2;
  const y = -h / 2;
  return new Graphics()
    .roundRect(x, y + 8, w, h, r)
    .fill({ color: P.line, alpha: 0.3 })
    .roundRect(x, y, w, h, r)
    .fill(LIGHT.cardLip)
    .roundRect(x, y, w, h - 10, r)
    .fill(LIGHT.card)
    .roundRect(x, y, w, h, r)
    .stroke({ width: 4, color: LIGHT.edge });
}

/** The plate colours: body, its darker edge and the highlight. */
const PLATE = {
  brass: [P.brass, P.brassDark, P.brassLight],
  red: [0xc9463d, 0x7e2421, 0xf08a7a],
} as const;

/** A brass (or red) name plate with ribbon tails, its text in cream. The plate is at most
 *  `maxW` wide (the tails reach 44 further each side); a longer text shrinks to fit. */
export function plate(text: string, size = 56, minW = 360, tone: keyof typeof PLATE = 'brass', maxW = Infinity): Container {
  const [body, dark, light] = PLATE[tone];
  const c = new Container();
  const t = fit(label(text, size, { fill: P.cream, stroke: { color: P.line, width: Math.max(5, size / 8) } }), maxW - 120);
  const w = Math.max(minW, t.width + 120);
  const h = size + 44;
  const g = new Graphics();
  for (const s of [-1, 1]) {
    const x0 = (s * w) / 2;
    g.poly([x0 - s * 30, -h / 2 + 18, x0 + s * 44, -h / 2 + 18, x0 + s * 24, 8, x0 + s * 44, h / 2 + 10, x0 - s * 30, h / 2 + 10])
      .fill(dark)
      .stroke({ width: 5, color: P.line, join: 'round' });
  }
  g.roundRect(-w / 2, -h / 2 + 6, w, h, 18).fill({ color: P.line, alpha: 0.5 });
  g.roundRect(-w / 2, -h / 2, w, h, 18).fill(dark);
  g.roundRect(-w / 2, -h / 2, w, h - 8, 18).fill(body);
  g.roundRect(-w / 2 + 16, -h / 2 + 8, w - 32, 8, 4).fill({ color: light, alpha: 0.9 });
  g.roundRect(-w / 2, -h / 2, w, h, 18).stroke({ width: 5, color: P.line });
  t.y = -3;
  c.addChild(g, t);
  return c;
}

/** A round brass medallion, the frame for icon buttons; the icon goes on top of it. Its shadow
 *  falls down and to the right; the light catches the rim's upper left. `dull`: one that can't be
 *  tapped now — a flat grey ring, no shine, no shadow, so it reads as off at a glance. */
export function medal(r: number, face: number = P.wood, dull = false): Graphics {
  const g = new Graphics();
  if (dull) {
    return g
      .circle(0, 0, r)
      .fill(P.offDark)
      .stroke({ width: 5, color: P.line, alpha: 0.6 })
      .circle(0, 0, r - 6)
      .fill(P.off)
      .circle(0, 0, r * 0.72)
      .fill(P.offDark)
      .stroke({ width: 4, color: P.line, alpha: 0.6 });
  }
  g.circle(r * 0.06, 6, r)
    .fill({ color: P.shade, alpha: 0.45 })
    .circle(0, 0, r)
    .fill(P.brassDark)
    .stroke({ width: 5, color: P.line })
    .circle(0, -3, r - 6)
    .fill(P.brass);
  g.arc(0, -3, r - 10, Math.PI * 1.02, Math.PI * 1.62).stroke({ width: Math.max(3, r * 0.09), color: P.brassLight, cap: 'round' });
  return g
    .circle(0, 0, r * 0.72)
    .fill(face)
    .stroke({ width: 4, color: P.line });
}
