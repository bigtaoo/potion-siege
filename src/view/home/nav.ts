// The home screen's five tabs, along the bottom or down the left side, and the sizes of the
// bars the page is laid out around.

import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import { bookIcon, bottle, chestIcon, fit as fitText, hammerIcon, ink, medal, P, redDot, swordsIcon, tappable, walnut } from '../kit';
import type { MenuFit } from '../viewport';
import { pointer } from './pointer';
import { HOME_TABS, type HomeActions, type HomeTab } from './types';

/** Bottom bar height on a portrait page, side rail width on a landscape one, top bar height. */
export const NAV = 210;
export const RAIL = 230;
export const TOP = 150;
/** How much darker than the room's walnut the bar is, so its light medals stand off it. */
const BAR_DIM = 0.45;
/** The five tabs: along the bottom of a portrait page, down the left of a landscape one; the
 *  battle tab in the middle is a big raised medallion. */
export function nav(root: Container, act: HomeActions, tab: HomeTab, fit: MenuFit, dots: Partial<Record<HomeTab, boolean>>, point = false): void {
  const { w, h, wide } = fit;
  const bar = new Graphics();
  // a walnut bar on a brass strip, darker than the room, its shadow on the room
  if (wide) {
    bar.rect(RAIL, 0, 14, h).fill({ color: P.shade, alpha: 0.35 });
    walnut(bar, 0, 0, RAIL, h, 0).rect(0, 0, RAIL - 14, h).fill({ color: P.shade, alpha: BAR_DIM });
    bar.rect(RAIL - 14, 0, 14, h).fill(P.brass).rect(RAIL - 14, 0, 4, h).fill(P.brassLight);
    bar.rect(RAIL, 0, 4, h).fill(P.line);
  } else {
    bar.rect(0, h - NAV - 18, w, 18).fill({ color: P.shade, alpha: 0.35 });
    walnut(bar, 0, h - NAV, w, NAV, 0).rect(0, h - NAV, w, NAV).fill({ color: P.shade, alpha: BAR_DIM });
    bar.rect(0, h - NAV, w, 14).fill(P.brass).rect(0, h - NAV + 2, w, 4).fill(P.brassLight);
    bar.rect(0, h - NAV - 4, w, 4).fill(P.line);
  }
  root.addChild(bar);
  HOME_TABS.forEach((id, i) => {
    const slot = tappable(new Container(), () => act.tab(id));
    slot.label = `tab_${id}`;
    const span = wide ? h / HOME_TABS.length : w / HOME_TABS.length;
    if (wide) slot.position.set(RAIL / 2 - 6, span * (i + 0.5));
    else slot.position.set(span * (i + 0.5), h - NAV / 2 + 8);
    const on = id === tab;
    const big = id === 'battle';
    const pointed = point && id === 'potions';
    if (pointed) {
      // the pointed tab glows, so the hand reads as "this tab" and not the start button above
      slot.addChild(new Graphics().roundRect(-span / 2 + 10, -NAV / 2 + 14, span - 20, NAV - 32, 28).fill({ color: P.brassLight, alpha: 0.35 }).stroke({ width: 8, color: P.brassLight }));
    }
    // every tab on the same medal: the open one lit green with a glow round it (short of its
    // caption, which would read the glow as its box), the rest on parchment, not dimmed: on the
    // dark bar a dimmed brown icon on wood was lost
    const icon = navIcon(id);
    // the battle medal rises out of the bar, clear of its caption below and in portrait of the card above
    const r = big ? (wide ? 84 : 92) : wide ? 52 : 56;
    const my = big ? (wide ? -26 : -40) : wide ? -32 : -24;
    if (on) slot.addChild(new Graphics().circle(0, my, r + 16).fill({ color: P.sunlight, alpha: 0.14 }).circle(0, my, r + 8).fill({ color: P.sunlight, alpha: 0.2 }));
    const md = medal(r, on ? P.greenOn : P.medalFace);
    md.y = icon.y = my;
    icon.scale.set(big ? 0.95 : (on ? 0.82 : 0.74) * (wide ? 1.05 : 1));
    slot.addChild(md);
    const cap = fitText(ink(t(`tabs.${id}`), 34, { fill: on ? P.brassLight : P.soft }), Math.min(span, RAIL) - 40);
    cap.y = big ? (wide ? 96 : 74) : wide ? 50 : 58;
    slot.addChild(icon, cap);
    if (dots[id]) redDot(slot, big ? 70 : 46, big ? (wide ? -96 : -110) : -62);
    root.addChild(slot);
    // the pointer comes down onto the potions tab beside the start button, clear of it
    // and of the workshop tab, or comes up into its rail slot from below
    if (pointed) {
      root.addChild(wide ? pointer(slot.x + 40, slot.y + 64, -0.6, 0.8) : pointer(slot.x + 8, slot.y - NAV / 2 + 10, Math.PI + 0.15, 0.72));
    }
  });
}
function navIcon(id: HomeTab): Container {
  if (id === 'potions') return bottle('fire', 110);
  if (id === 'workshop') return hammerIcon();
  if (id === 'battle') return swordsIcon();
  if (id === 'codex') return bookIcon();
  return chestIcon();
}
