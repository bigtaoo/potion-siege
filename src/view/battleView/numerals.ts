// The battle's numbers (a coin's +5, a hit's -12, a streak's ×7, the wall's losses) as bitmap text:
// each style's few glyphs are drawn once onto a texture, and a new number only lays them out. A
// canvas Text draws its whole string again and uploads it on every change, and a horde changes
// these numbers many times a second. Words stay canvas Text: they are in every language.

import { BitmapFont, BitmapText, Cache, DynamicBitmapFont, type Text, type TextStyleOptions } from 'pixi.js';
import { getLocale } from '../../i18n';
import { label } from '../ui';

/** Whether `text` is a number a numeral font can show: digits after one sign. */
export const isNumeral = (text: string): boolean => /^[+\-×]?\d+$/.test(text);

const CHARS = '0123456789+-×';
/** The fonts installed, by what they were asked for. */
const names = new Map<string, string>();
/** Half each font's stroke, in pixels at the size it was installed for. */
const leads = new Map<string, number>();

/** The side of a font's glyph page, in its own pixels: the smallest power of two from 128 that
 *  holds every glyph `size` high with `pad` around it (Pixi's 512 is a 1024² canvas at resolution
 *  2, mostly empty for 13 glyphs). A guess on the small side only adds a page. */
export function pageSize(size: number, pad: number): number {
  const w = 0.7 * size + 2 * pad;
  const h = 1.3 * size + 2 * pad;
  let side = 128;
  while (side < 512 && Math.floor(side / w) * Math.floor(side / h) < CHARS.length) side *= 2;
  return side;
}

/** The bitmap font drawing numbers as `label(…, size, style)` draws them in the language's font,
 *  `key` naming the style. Its glyphs are drawn `res` times over, for a number shown up to that
 *  much bigger. Installed on first use; null where there is no canvas to draw glyphs on (the tests,
 *  in node, or under a stand-in document): the numbers are canvas Text there. */
export function numeralFont(key: string, size: number, style: TextStyleOptions, res = 1): string | null {
  if (typeof document === 'undefined') return null;
  const asked = `${key}|${size}|${res}|${getLocale()}`;
  const known = names.get(asked);
  if (known !== undefined) return known || null;
  const probe = label('', size, style);
  let name = `num:${asked}`;
  try {
    const style = probe.style;
    const pad = 4 + (style._stroke?.width ?? 0) + (style.dropShadow ? style.dropShadow.distance : 0);
    const was = DynamicBitmapFont.defaultOptions.textureSize;
    DynamicBitmapFont.defaultOptions.textureSize = pageSize(size, pad);
    try {
      BitmapFont.install({ name, style, chars: CHARS, resolution: res });
    } finally {
      DynamicBitmapFont.defaultOptions.textureSize = was;
    }
    const font = Cache.get<BitmapFont>(`${name}-bitmap`);
    // held for the session as the art is: Pixi's GC would drop a page unseen for a minute and
    // upload it again mid-battle
    for (const page of font.pages) page.texture.source.autoGarbageCollect = false;
    // Pixi draws each glyph `stroke × size / 100 / 2` right of and below where a label draws it;
    // the offsets count in units of size / 100, so that is half the stroke in them
    const half = (style._stroke?.width ?? 0) / 2;
    for (const c of Object.values(font.chars)) {
      c.xOffset -= half;
      c.yOffset -= half;
    }
    leads.set(name, half);
  } catch {
    // a page without a 2D canvas to draw the glyphs on (a stand-in document in the tests)
    name = '';
  }
  probe.destroy();
  names.set(asked, name);
  return name || null;
}

/** A number in the font `font` at `size`, centred on its position as a label is. */
export function numeralText(font: string, size: number): BitmapText {
  const t = new BitmapText({ text: '', style: { fontFamily: font, fontSize: size } });
  t.anchor.set(0.5);
  return t;
}

/** A number drawn as `label('', size, style)` draws it: in the font `numeralFont` gives, or as that
 *  label where there is none. */
export function numeralLabel(key: string, size: number, style: TextStyleOptions, res = 1): BitmapText | Text {
  const font = numeralFont(key, size, style, res);
  return font ? numeralText(font, size) : label('', size, style);
}

/** How far right of a label's left edge a left-anchored number `t` starts its ink: half the
 *  stroke for a bitmap number (its box is the digits' advance alone; a label's takes in the
 *  stroke), none for a label. */
export function numeralLead(t: BitmapText | Text): number {
  return t instanceof BitmapText ? (leads.get(String(t.style.fontFamily)) ?? 0) : 0;
}
