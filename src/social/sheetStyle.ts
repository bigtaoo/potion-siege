// The look the HTML panels share (the sheet, the pass track, the result strip): the game's
// parchment boards in a walnut frame with a brass rim, its bold font, its button faces with a
// lip under them, and scrollbars drawn in brass on parchment. Every colour comes from the
// palette (view/kit/palette.ts, docs/style.md); nothing here picks its own.

import { getLocale } from '../i18n';
import { P } from '../view/kit/palette';

/** A palette colour as CSS. */
export const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;

/** A palette colour with `a` of alpha, as CSS. */
export const rgba = (c: number, a: number): string => `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${a})`;

/** The game's own font list, as view/ui.ts draws its words with: the system's bold font, and for
 *  Japanese, Korean and Thai the one that has their script (kept in step with ui.ts by hand). */
export function fontFamily(locale = getLocale()): string {
  if (locale === 'ja') return '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", Meiryo, "Noto Sans CJK JP", system-ui, sans-serif';
  if (locale === 'ko') return '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", system-ui, sans-serif';
  if (locale === 'th') return 'system-ui, "Segoe UI", "Leelawadee UI", Thonburi, "Noto Sans Thai", Tahoma, sans-serif';
  return 'system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
}

/** Draws `el`'s words in the game's font for the language now picked (an inline style, as the
 *  language can change after the style sheet went in). */
export function inGameFont(el: { setAttribute(k: string, v: string): void }): void {
  el.setAttribute('style', `font-family:${fontFamily()}`);
}

/** The dark outline the game's words on a button face are drawn with. */
export const OUTLINE = `0 0 2px ${hex(P.line)},0 1px 1px ${hex(P.line)},0 2px 0 ${hex(P.line)}`;

/** Brass scrollbars on a parchment track for `sel`, the webkit ones drawn round; Firefox, which
 *  has no such parts, gets the two colours. */
export function scrollbars(sel: string): string {
  return `${sel}::-webkit-scrollbar{width:12px;height:12px}
${sel}::-webkit-scrollbar-track{background:${hex(P.paperDark)};border-radius:6px}
${sel}::-webkit-scrollbar-thumb{background:${hex(P.brass)};border:2px solid ${hex(P.paperDark)};border-radius:6px;
  box-shadow:inset 0 1px 0 ${hex(P.brassLight)},inset 0 -1px 0 ${hex(P.brassDark)}}
${sel}::-webkit-scrollbar-corner{background:transparent}
@supports not selector(::-webkit-scrollbar){${sel}{scrollbar-width:thin;scrollbar-color:${hex(P.brass)} ${hex(P.paperDark)}}}
`;
}

/** A button face in `face` over a `lip` of its shade, words in `ink` (outlined when light on a
 *  bright face, as the game's buttons are). */
export function face(face: number, lip: number, ink: number, outline = true): string {
  return `background:${hex(face)};color:${hex(ink)};box-shadow:0 4px 0 ${hex(lip)},0 6px 6px ${rgba(P.shade, 0.25)};` +
    (outline ? `text-shadow:${OUTLINE};` : 'text-shadow:none;');
}

/** The sheet's own rules (social/sheet.ts). */
export const SHEET_CSS = `
.ps-so{position:fixed;inset:0;z-index:11;display:flex;align-items:center;justify-content:center;
  background:${rgba(P.shade, 0.62)};touch-action:manipulation;font-weight:800;font-size:16px;line-height:1.35;color:${hex(P.ink)}}
.ps-so-box{width:min(460px,calc(100vw - 20px));max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;
  padding:12px 16px 16px;border-radius:18px;background:${hex(P.paper)};border:6px solid ${hex(P.wood)};
  box-shadow:0 0 0 2px ${hex(P.brassDark)},inset 0 0 0 2px ${hex(P.brass)},inset 0 3px 0 2px ${hex(P.paperDark)},0 10px 40px ${rgba(P.shade, 0.6)}}
.ps-so-head{display:flex;align-items:center;gap:8px;margin:0 0 8px;padding-bottom:6px;border-bottom:2px solid ${hex(P.paperDark)}}
.ps-so-title{flex:1;font-size:21px;color:${hex(P.ink)}}
.ps-so h3{margin:14px 0 6px;font-size:16px;color:${hex(P.ink)}}
.ps-so p{margin:6px 0}
.ps-so .ps-so-soft{color:${hex(P.inkSoft)};font-weight:700;font-size:14px}
.ps-so-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0}
.ps-so-card{background:${hex(P.cream)};border:1px solid ${hex(P.paperDark)};border-bottom-width:3px;border-radius:12px;padding:8px 10px;margin:6px 0}
.ps-so-grow{flex:1;min-width:0}
.ps-so button{font:inherit;border:0;border-radius:10px;padding:8px 12px;margin-bottom:4px;cursor:pointer;
  ${face(P.wood, P.woodDark, P.cream, false)}}
.ps-so button:active{transform:translateY(2px);box-shadow:0 2px 0 ${hex(P.woodDark)}}
.ps-so button.ps-so-go{${face(P.green, P.greenDark, P.gloss)}}
.ps-so button.ps-so-go:active{box-shadow:0 2px 0 ${hex(P.greenDark)}}
.ps-so button.ps-so-warn{${face(P.red, P.redDark, P.gloss)}}
.ps-so button.ps-so-warn:active{box-shadow:0 2px 0 ${hex(P.redDark)}}
.ps-so button.ps-so-x{background:none;box-shadow:none;color:${hex(P.inkSoft)};font-size:22px;padding:2px 8px;margin:0}
.ps-so button:disabled,.ps-so button:disabled:active{${face(P.off, P.offDark, P.gloss, false)}transform:none;cursor:default}
.ps-so input{box-sizing:border-box;border-radius:10px;border:2px solid ${hex(P.paperDark)};background:${hex(P.cream)};color:${hex(P.ink)};
  font-weight:800;font-size:18px;line-height:1.2;font-family:inherit;padding:8px 10px;-webkit-user-select:text;user-select:text;min-width:0}
.ps-so input:focus{outline:2px solid ${hex(P.brass)};outline-offset:1px}
.ps-so input::placeholder{color:${hex(P.inkSoft)}}
.ps-so .ps-so-code{font:800 26px/1.2 ui-monospace,Consolas,monospace;letter-spacing:2px;white-space:nowrap;min-width:max-content;color:${hex(P.ink)};
  -webkit-user-select:all;user-select:all}
.ps-so .ps-so-tag{font-size:12px;background:${hex(P.brass)};color:${hex(P.ink)};border-radius:6px;padding:1px 6px}
.ps-so .ps-so-good{color:${hex(P.greenInk)}}
.ps-so .ps-so-bad{color:${hex(P.redInk)}}
.ps-so-toast{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:12;border:2px solid ${hex(P.brass)};border-radius:10px;
  padding:8px 14px;font-weight:800;font-size:15px;line-height:1.3;${face(P.wood, P.woodDark, P.cream, false)}}
.ps-so-toast.ps-so-oops{${face(P.redDark, P.line, P.cream, false)}}
.ps-so img{display:block;max-width:100%;max-height:calc(100vh - 140px);margin:0 auto;border-radius:10px;border:2px solid ${hex(P.brass)}}
${scrollbars('.ps-so-box')}`;
