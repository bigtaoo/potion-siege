// A blank canvas to bake a small texture on once (a star, a disc, a crescent), and its 2d drawing.

/** A canvas `w` by `h` and its 2d drawing, or null where there is no page to draw on (the tests,
 *  in node) or no 2d drawing: a plain square stands in then. */
export function bakeCanvas(w: number, h = w): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  return ctx ? { c, ctx } : null;
}
