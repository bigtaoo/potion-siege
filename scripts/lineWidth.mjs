// The rules behind scripts/checkLineWidth.mjs, apart from the walk over the disk so the tests can
// run them: how wide a line is, and what a set of counts of over-wide lines says against a baseline.

export const MAX_WIDTH = 160;

/** How many lines of `text` are wider than `max`, counted in code points (a 汉字 is one). */
export function wideLines(text, max = MAX_WIDTH) {
  let n = 0;
  for (const line of text.split('\n')) if ([...line.replace(/\r$/, '')].length > max) n++;
  return n;
}

/**
 * The complaints for `counts` ([path, over-wide lines] pairs, paths with forward slashes): a file
 * with lines over the width that the baseline does not hold, and a held file that has more of them
 * than its cap, fewer (its cap should follow it down), none (it should leave the list) or is gone.
 * Empty when all is well.
 */
export function widthErrors(counts, baseline, max = MAX_WIDTH) {
  const errors = [];
  const seen = new Set();
  const where = 'scripts/lineWidthBaseline.json (npm run check:linewidth -- --lower)';
  for (const [path, wide] of counts) {
    const cap = baseline[path];
    if (cap === undefined) {
      if (wide > 0) errors.push(`${path}: ${wide} line${wide > 1 ? 's' : ''} over ${max} characters; break ${wide > 1 ? 'them' : 'it'}`);
      continue;
    }
    seen.add(path);
    if (wide > cap) errors.push(`${path}: ${wide} lines over ${max} characters, more than its ${cap}; break the new ones`);
    else if (wide === 0) errors.push(`${path}: no line over ${max} left; take it out of ${where}`);
    else if (wide < cap) errors.push(`${path}: down to ${wide} lines over ${max}; lower it from ${cap} to ${wide} in ${where}`);
  }
  for (const path of Object.keys(baseline)) {
    if (!seen.has(path)) errors.push(`${path}: gone; take it out of ${where}`);
  }
  return errors;
}

/** The baseline lowered to `counts`: entries only ever go down or away, never up or in. */
export function lowered(counts, baseline) {
  const now = new Map(counts);
  const out = {};
  for (const [path, cap] of Object.entries(baseline)) {
    const wide = now.get(path) ?? 0;
    if (wide > 0) out[path] = Math.min(cap, wide);
  }
  return out;
}
