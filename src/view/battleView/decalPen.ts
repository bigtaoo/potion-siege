// What the ground's wear is drawn with: the few Graphics calls it uses, so the same drawing goes
// onto a canvas once per chapter (baked into one texture, nothing redrawn or re-batched a frame)
// or, where there is no canvas (the tests), into a Graphics as before.

/** How a shape is filled: a colour, and how opaque. */
export interface PenFill {
  color: number;
  alpha?: number;
}

/** How a path is stroked. */
export interface PenStroke extends PenFill {
  width: number;
  cap?: 'butt' | 'round' | 'square';
  join?: 'miter' | 'round' | 'bevel';
}

/** The part of Graphics the wear is drawn with; a Graphics is one. Each fill or stroke ends the
 *  shapes before it. */
export interface Pen {
  moveTo(x: number, y: number): Pen;
  lineTo(x: number, y: number): Pen;
  arc(x: number, y: number, r: number, from: number, to: number): Pen;
  circle(x: number, y: number, r: number): Pen;
  ellipse(x: number, y: number, rx: number, ry: number): Pen;
  poly(points: number[]): Pen;
  fill(style: PenFill): Pen;
  stroke(style: PenStroke): Pen;
}

const rgba = ({ color, alpha = 1 }: PenFill): string => `rgba(${(color >> 16) & 255},${(color >> 8) & 255},${color & 255},${alpha})`;

/** A Pen onto a 2D canvas, `dy` added to every y (the canvas starts that far down the field). */
export class CanvasPen implements Pen {
  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly dy = 0,
  ) {
    ctx.beginPath();
  }

  moveTo(x: number, y: number): this {
    this.ctx.moveTo(x, y + this.dy);
    return this;
  }

  lineTo(x: number, y: number): this {
    this.ctx.lineTo(x, y + this.dy);
    return this;
  }

  arc(x: number, y: number, r: number, from: number, to: number): this {
    this.ctx.arc(x, y + this.dy, r, from, to);
    return this;
  }

  circle(x: number, y: number, r: number): this {
    this.ctx.moveTo(x + r, y + this.dy);
    this.ctx.arc(x, y + this.dy, r, 0, Math.PI * 2);
    this.ctx.closePath();
    return this;
  }

  ellipse(x: number, y: number, rx: number, ry: number): this {
    this.ctx.moveTo(x + rx, y + this.dy);
    this.ctx.ellipse(x, y + this.dy, rx, ry, 0, 0, Math.PI * 2);
    this.ctx.closePath();
    return this;
  }

  poly(points: number[]): this {
    this.ctx.moveTo(points[0], points[1] + this.dy);
    for (let i = 2; i < points.length; i += 2) this.ctx.lineTo(points[i], points[i + 1] + this.dy);
    this.ctx.closePath();
    return this;
  }

  fill(style: PenFill): this {
    this.ctx.fillStyle = rgba(style);
    this.ctx.fill();
    this.ctx.beginPath();
    return this;
  }

  stroke(style: PenStroke): this {
    const c = this.ctx;
    c.strokeStyle = rgba(style);
    c.lineWidth = style.width;
    c.lineCap = style.cap ?? 'butt';
    c.lineJoin = style.join ?? 'miter';
    c.stroke();
    c.beginPath();
    return this;
  }
}
