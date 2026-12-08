// Markdown pieces for `npm run gdd` (scripts/gdd.test.ts): tables, flattened settings, and the
// marker pairs a doc keeps its generated blocks between.
//
//   <!-- gdd:begin NAME -->
//   ...generated, never edited by hand...
//   <!-- gdd:end NAME -->

/** A number as the docs print it: no float noise, no trailing zeros. */
export function num(v: number): string {
  return String(Number(v.toFixed(4)));
}

/** A value of balance.json as one table cell. */
export function cell(v: unknown): string {
  if (typeof v === 'number') return num(v);
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(cell).join(' / ');
  if (v && typeof v === 'object') return pairs(v as Record<string, unknown>);
  return String(v);
}

/** `{a: 1, b: {c: 2}}` as `a 1, b {c 2}`. */
export function pairs(o: Record<string, unknown>): string {
  return Object.entries(o)
    .map(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? `${k} {${pairs(v as Record<string, unknown>)}}` : `${k} ${cell(v)}`))
    .join(', ');
}

/** A markdown table; `|` in a cell is escaped. */
export function table(head: string[], rows: (string | number)[][]): string {
  const esc = (s: string | number) => String(s).replace(/\|/g, '\\|');
  const line = (r: (string | number)[]) => `| ${r.map(esc).join(' | ')} |`;
  return [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n');
}

/** Every leaf of `o` as a `path | value` row, arrays kept whole; `skip` leaves keys out. */
export function flatRows(o: Record<string, unknown>, prefix = '', skip: string[] = []): string[][] {
  const rows: string[][] = [];
  for (const [k, v] of Object.entries(o)) {
    if (skip.includes(k)) continue;
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) rows.push(...flatRows(v as Record<string, unknown>, path));
    else rows.push([`\`${path}\``, cell(v)]);
  }
  return rows;
}

/** A `key | value` table of `o`'s leaves. */
export function settings(o: Record<string, unknown>, skip: string[] = []): string {
  return table(['键', '值'], flatRows(o, '', skip));
}

const begin = (name: string) => `<!-- gdd:begin ${name} -->`;
const end = (name: string) => `<!-- gdd:end ${name} -->`;

/** The block names `doc` keeps markers for, in order. */
export function blockNames(doc: string): string[] {
  return [...doc.matchAll(/<!-- gdd:begin ([\w-]+) -->/g)].map((m) => m[1]);
}

/** `doc` with each named block's body replaced by `blocks[name]`. Throws on a marker without a
 *  block, a block without a marker, or a begin without its end. */
export function splice(doc: string, blocks: Record<string, string>): string {
  const names = blockNames(doc);
  const missing = names.filter((n) => !(n in blocks));
  if (missing.length) throw new Error(`no generator for block(s): ${missing.join(', ')}`);
  const unused = Object.keys(blocks).filter((n) => !names.includes(n));
  if (unused.length) throw new Error(`no marker for block(s): ${unused.join(', ')}`);
  let out = doc;
  for (const name of names) {
    const a = out.indexOf(begin(name));
    const b = out.indexOf(end(name), a);
    if (b < 0) throw new Error(`block ${name} has no end marker`);
    out = `${out.slice(0, a + begin(name).length)}\n${blocks[name].trim()}\n${out.slice(b)}`;
  }
  return out;
}
