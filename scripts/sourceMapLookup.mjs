// Reading a source map (v3) without a dependency: the `mappings` string decoded once, then a
// generated `line:col` from a stack or an `anomaly` event's `src` traced back to the source file,
// line and column it came from. Used by scripts/symbolicate.mjs.
//
// Positions follow what the browser reports: lines and columns both count from 1 (ErrorEvent's
// lineno/colno, V8 and Safari stack frames). A source map counts columns from 0 and lines from 0.

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const DIGIT = new Map([...B64].map((c, i) => [c, i]));

/** The numbers in one base64 VLQ segment (`AAgBC` → [0, 0, 16, 1]). */
export function decodeVlq(segment) {
  const out = [];
  let value = 0;
  let shift = 0;
  for (const c of segment) {
    const d = DIGIT.get(c);
    if (d === undefined) throw new Error(`not a base64 VLQ digit: ${JSON.stringify(c)}`);
    value += (d & 31) << shift;
    if (d & 32) {
      shift += 5;
      continue;
    }
    out.push(value & 1 ? -(value >>> 1) : value >>> 1);
    value = 0;
    shift = 0;
  }
  if (shift) throw new Error('a VLQ number runs past the end of its segment');
  return out;
}

/**
 * `mappings` as one array per generated line, each a list of segments with absolute values:
 * [genCol] or [genCol, source, line, col] or [genCol, source, line, col, name], all from 0,
 * in the order the map gives them (ascending genCol).
 */
export function decodeMappings(mappings) {
  const lines = [];
  let source = 0;
  let line = 0;
  let col = 0;
  let name = 0;
  for (const text of mappings.split(';')) {
    const segs = [];
    let genCol = 0;
    for (const raw of text ? text.split(',') : []) {
      if (!raw) continue;
      const v = decodeVlq(raw);
      genCol += v[0];
      if (v.length === 1) {
        segs.push([genCol]);
        continue;
      }
      source += v[1];
      line += v[2];
      col += v[3];
      if (v.length >= 5) {
        name += v[4];
        segs.push([genCol, source, line, col, name]);
      } else segs.push([genCol, source, line, col]);
    }
    lines.push(segs);
  }
  return lines;
}

/** `sources[i]` as a repository path: `../../src/app.ts` from `assets/` reads `src/app.ts`. */
export function cleanSource(source, sourceRoot = '') {
  const parts = [];
  for (const p of `${sourceRoot ? sourceRoot.replace(/\/?$/, '/') : ''}${source}`.replace(/\\/g, '/').split('/')) {
    if (p === '..') parts.pop();
    else if (p && p !== '.') parts.push(p);
  }
  const path = parts.join('/');
  const at = path.search(/(^|\/)(src|node_modules)\//);
  return at > 0 ? path.slice(at + 1) : path;
}

/**
 * Where generated `line:col` (both from 1) came from, or null when the map has nothing there
 * (a line past its end, or a column ahead of the line's first segment). `decoded` is
 * decodeMappings(map.mappings), passed in to decode a big map once for many lookups.
 * The answer's line and column count from 1; `code` is that source line when the map carries
 * sourcesContent.
 */
export function originalPosition(map, line, col, decoded = decodeMappings(map.mappings)) {
  const segs = decoded[line - 1];
  if (!segs) return null;
  const want = col - 1;
  let hit = null;
  for (const s of segs) {
    if (s[0] > want) break;
    hit = s;
  }
  if (!hit || hit.length < 4) return null;
  const content = map.sourcesContent?.[hit[1]];
  return {
    source: cleanSource(map.sources[hit[1]] ?? '?', map.sourceRoot),
    line: hit[2] + 1,
    col: hit[3] + 1,
    name: hit.length >= 5 ? (map.names?.[hit[4]] ?? null) : null,
    code: typeof content === 'string' ? (content.split(/\r?\n/)[hit[2]] ?? null) : null,
  };
}

/**
 * A position as an `anomaly` event's `src` (`index-abc.js:1:2345`, scripts/perfReport errorProps)
 * or a stack frame's tail (`https://h/assets/index-abc.js:1:2345`), or a bare `1:2345`.
 * `file` is the script's file name alone ('' for a bare position).
 */
export function parsePosition(text) {
  const m = /^(?:(.*?):)?(\d+):(\d+)\)?$/.exec(String(text).trim());
  if (!m) return null;
  const file = (m[1] ?? '').split(/[?#]/)[0].split('/').pop() ?? '';
  return { file, line: Number(m[2]), col: Number(m[3]) };
}
