// How many particles the battle's effects throw, by the render quality level (view/quality.ts):
// all of them on high, half on low, none on saver (its flashes and rings stay); and whether the
// small trims (an HP bar's brass rim and lit top) are drawn, only on high. Set once by the app to
// read its live level; until then everything is drawn.

let level: () => string = () => 'high';

/** Reads the quality level's name (LevelSettings.name) from `read` from now on. */
export function readFxTier(read: () => string): void {
  level = read;
}

/** `n` particles at full quality, at this frame's level. */
export function particles(n: number): number {
  const name = level();
  return name === 'saver' ? 0 : name === 'low' ? Math.ceil(n / 2) : n;
}

/** Whether this frame's level draws the small trims: only high. */
export function trims(): boolean {
  return level() === 'high';
}
