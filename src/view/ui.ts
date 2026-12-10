import { Graphics, Text, type TextStyleOptions } from 'pixi.js';
import { getLocale, type Locale } from '../i18n';
import { askedSize, textSize } from './access';

export const COLORS = {
  bg: 0x0e1a2b,
  field: 0x24405e,
  fieldEdge: 0x1a3048,
  wall: 0x8a7a66,
  wallTop: 0xb3a38c,
  cell: 0x1b2f45,
  gold: 0xffcf3f,
  text: 0xffffff,
  dim: 0x000000,
  button: 0x2f9e5b,
  card: 0x1f3550,
  hpBack: 0x3a1010,
  hp: 0xe5484d,
};

export const HERO_COLORS = {
  arcane: 0xb46cff,
  fire: 0xff6a3d,
  ice: 0x6fd8ff,
  lightning: 0xffe14d,
  poison: 0x7ed957,
  wind: 0x8fe3c8,
  light: 0xfff27a,
  metal: 0xb8c4cc,
  vine: 0x4caf50,
  tide: 0x2ab3b8,
  stone: 0xc4733a,
  umbra: 0x7b6ad6,
  amber: 0xe8a020,
  // the comet's night blue (#1b2a6b) is too dark for a chip on the dark boards: its brighter cousin
  comet: 0x5b6fe0,
  charm: 0xe8508a,
} as const;

/** The system fonts: Chinese, Japanese and Korean each want their own CJK font first (the
 *  same characters are drawn differently), and Thai one that has its script on Windows. */
const FONT = 'system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
const LOCAL_FONT: Partial<Record<Locale, string>> = {
  ja: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", Meiryo, "Noto Sans CJK JP", system-ui, sans-serif',
  ko: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", system-ui, sans-serif',
  th: 'system-ui, "Segoe UI", "Leelawadee UI", Thonburi, "Noto Sans Thai", Tahoma, sans-serif',
};

export function label(text: string, size: number, style: TextStyleOptions = {}): Text {
  const out = new Text({
    text,
    style: {
      fontFamily: LOCAL_FONT[getLocale()] ?? FONT,
      // the large text switch draws the small words bigger (access.ts)
      fontSize: textSize(size),
      fontWeight: '800',
      fill: COLORS.text,
      stroke: { color: 0x0a1320, width: Math.max(4, size / 8) },
      align: 'center',
      ...style,
    },
  });
  out.anchor.set(0.5);
  askedSize(out, size);
  return out;
}

/** The crystal, the currency kept between battles: a cut gem in the cel-shaded style. */
export function gem(g: Graphics, x: number, y: number, r: number): Graphics {
  const top = [x - r, y - r * 0.35, x - r * 0.55, y - r, x + r * 0.55, y - r, x + r, y - r * 0.35];
  return g
    .poly([...top, x, y + r])
    .fill(0x4fd6ff)
    .poly([x - r, y - r * 0.35, x + r, y - r * 0.35, x, y + r])
    .fill(0x2a9fd8)
    .poly([x - r * 0.55, y - r, x - r * 0.1, y - r, x - r * 0.45, y - r * 0.35])
    .fill(0xd8f7ff)
    .poly([...top, x, y + r])
    .stroke({ width: Math.max(3, r / 5), color: 0x0e0c12, join: 'round' });
}
