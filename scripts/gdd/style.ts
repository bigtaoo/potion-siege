// The generated block of docs/style.md (`npm run gdd`): the palette tokens of
// src/view/kit/palette.ts with their hex and, where the source has one, its doc comment. Read as
// text, since the comments are the point and an import drops them.

import { readText } from './files';
import { table } from './markdown';

interface Token {
  group: string;
  name: string;
  hex: string;
  note: string;
}

/** The tokens of each `export const NAME = { ... }` in `source`, in order; a token inside a nested
 *  `key: { ... }` is grouped as `NAME.key`. A doc comment belongs to the token right under it. */
export function paletteTokens(source: string): Token[] {
  const out: Token[] = [];
  const path: string[] = [];
  let note: string[] = [];
  let inNote = false;
  for (const raw of source.split('\n')) {
    const line = raw.trim();
    const head = /^export const (\w+) = \{$/.exec(line);
    if (head) {
      path.splice(0, path.length, head[1]);
      note = [];
      continue;
    }
    if (!path.length) continue;
    if (line.startsWith('/**')) {
      inNote = true;
      note = [];
    }
    if (inNote) {
      note.push(line.replace(/^\/\*\*|^\*\/|\*\/$|^\*/g, '').trim());
      if (line.endsWith('*/')) inNote = false;
      continue;
    }
    if (!line || line.startsWith('//')) continue;
    const tok = /^(\w+): 0x([0-9a-f]{6}),/i.exec(line);
    const open = /^(\w+): \{$/.exec(line);
    if (tok) out.push({ group: path.join('.'), name: tok[1], hex: `#${tok[2].toLowerCase()}`, note: note.join(' ').trim() });
    else if (open) path.push(open[1]);
    else if (line.startsWith('}')) path.pop();
    note = [];
  }
  return out;
}

/** Every block of docs/style.md, by name. */
export function styleBlocks(palettePath: string): Record<string, string> {
  const tokens = paletteTokens(readText(palettePath));
  if (!tokens.length) throw new Error(`${palettePath}: no palette tokens found`);
  const rows = tokens.map((t) => [`\`${t.group}.${t.name}\``, `\`${t.hex}\``, t.note || '—']);
  return { palette: table(['代号', '色值', '源码注释（用途）'], rows) };
}
