// The shop tab where the web host sells (S21 §6): one scrolling page of the daily freebies, the
// paid cards (the starter kit, three crystal packs, no ads, Restore) and the potions for sale;
// on a wide page the freebies and the potions on the left, the paid cards on the right. Prices
// are the host's, … until it says; while a purchase is under way a cover takes every tap.

import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import type { MetaSave } from '../../sim/meta';
import { balanced, chestIcon, fit as fitText, ink, LIGHT, lightTile, P, PillButton, tappable } from '../kit';
import { scrollList } from '../scroll';
import { gem } from '../ui';
import type { Area } from './shared';
import { tick } from './shared';
import { CARD_GAP, cardH, CHEST_ALONE_H, dailyPanel, lockedForSale, noAdsIcon, PANEL_PAD, spinner, titledPanel, unlockPanel } from './shopTab';
import type { HomeActions, ShopCard, ShopView } from './types';

/** How far down the page is scrolled, kept over a rebuild (a price come in, a purchase). */
let scrolled: number | null = null;

/** Opens the page from the top again (another tab was opened). */
export function scrollShop(): void {
  scrolled = null;
}

const GAP = 50;
const EDGE = 50;
const ROW_H = 250;
const GEM_H = 400;
const HEAD = 110;
const NOTE_H = 56;
const RESTORE_H = 80;
/** A row card's line: four lines at most before it shrinks (the narrow column of a wide page). */
const LINE_MAX_H = 148;

export function webShop(root: Container, m: MetaSave, act: HomeActions, a: Area, today: string, ads: boolean, hosted: boolean, shop: ShopView): void {
  const showAd = ads || hosted;
  const locked = lockedForSale(m);
  const cols = locked.length <= 2 ? 2 : 3;
  const rows = Math.ceil(locked.length / cols);
  const uh = PANEL_PAD + rows * cardH(cols) + (rows - 1) * CARD_GAP;
  const dh = showAd ? 760 : CHEST_ALONE_H;
  const top = a.y + 10;
  const list = scrollList(a.w, a.y + a.h - 6 - top, scrolled ?? 0, (y) => (scrolled = y), true);
  list.view.position.set(a.x, top);
  const c = list.content;
  let end: number;
  if (a.wide) {
    const w = Math.min(1100, (a.w - 3 * GAP) / 2);
    const xl = a.w / 2 - GAP / 2 - w / 2;
    const xr = a.w / 2 + GAP / 2 + w / 2;
    dailyPanel(c, m, act, today, ads, showAd, xl, EDGE + dh / 2, w, dh);
    let y = EDGE + dh + GAP;
    if (locked.length > 0) {
      unlockPanel(c, m, act, locked, cols, xl, y + uh / 2, w, uh, cardH(cols));
      y += uh + GAP;
    }
    end = Math.max(y, EDGE + paidPanel(c, act, shop, xr, EDGE, w) + GAP);
  } else {
    const w = Math.min(1000, a.w - 60);
    const x = a.w / 2;
    dailyPanel(c, m, act, today, ads, showAd, x, EDGE + dh / 2, w, dh);
    let y = EDGE + dh + GAP;
    y += paidPanel(c, act, shop, x, y, w) + GAP;
    if (locked.length > 0) {
      unlockPanel(c, m, act, locked, cols, x, y + uh / 2, w, uh, cardH(cols));
      y += uh + GAP;
    }
    end = y;
  }
  list.fill(end);
  scrolled = list.offset;
  root.addChild(list.view);
  if (shop.busy) root.addChild(busyCover(a));
}

/** The paid cards in a titled panel whose top is at `top`; returns how tall it is. */
function paidPanel(root: Container, act: HomeActions, shop: ShopView, x: number, top: number, w: number): number {
  const iw = w - 60;
  const h =
    HEAD +
    (shop.note ? NOTE_H : 0) +
    (shop.starter ? ROW_H + CARD_GAP : 0) +
    (shop.gems.length > 0 ? GEM_H + CARD_GAP : 0) +
    (shop.noAds ? ROW_H + CARD_GAP : 0) +
    RESTORE_H;
  const c = titledPanel(root, shop.head, x, top + h / 2, w, h);
  let y = -h / 2 + HEAD;
  if (shop.note) {
    const note = fitText(ink(shop.note, 34, { fill: P.brassDark }), iw);
    note.label = 'shopNote';
    note.y = y + NOTE_H / 2 - 16;
    c.addChild(note);
    y += NOTE_H;
  }
  const button = (card: ShopCard, bw: number): Container => buyButton(act, card, bw, shop.busy);
  if (shop.starter) {
    const art = chestIcon();
    art.scale.set(1.1);
    c.addChild(at(rowCard(shop.starter, iw, art, button), 0, y + ROW_H / 2));
    y += ROW_H + CARD_GAP;
  }
  if (shop.gems.length > 0) {
    const n = shop.gems.length;
    const cw = (iw - (n - 1) * CARD_GAP) / n;
    shop.gems.forEach((card, i) => c.addChild(at(gemCard(card, i, cw, button), (i - (n - 1) / 2) * (cw + CARD_GAP), y + GEM_H / 2)));
    y += GEM_H + CARD_GAP;
  }
  if (shop.noAds) {
    c.addChild(at(rowCard(shop.noAds, iw, noAdsIcon(), button), 0, y + ROW_H / 2));
    y += ROW_H + CARD_GAP;
  }
  // Restore, under the cards: a store wants it where its purchases are
  const restore = tappable(fitText(ink(shop.restore, 32, { fill: P.brassDark }), iw), () => act.restoreItems?.());
  restore.label = 'restoreItems';
  restore.y = y + RESTORE_H / 2 - 20;
  c.addChild(restore);
  return h;
}

function at<T extends Container>(c: T, x: number, y: number): T {
  c.position.set(x, y);
  return c;
}

/** The price, … and no tap until the host has said it; owned: a tick and the word instead. */
function buyButton(act: HomeActions, card: ShopCard, w: number, busy: boolean): Container {
  if (card.owned) {
    const c = new Container();
    const tk = tick(30);
    tk.x = -w / 2 + 40;
    const word = fitText(ink(t('store.owned'), 40, { fill: P.greenInk }), w - 90);
    word.anchor.set(0, 0.5);
    word.position.set(tk.x + 44, -2);
    c.addChild(tk, word);
    return c;
  }
  const b = new PillButton(card.price ?? '…', w, 96, 'green', () => act.buyItem?.(card.id), 44).setEnabled(card.price !== null && !busy);
  b.label = `buy_${card.id}`;
  return b;
}

/** A low card across: the art left, the name and its line in the middle, the button right. */
function rowCard(card: ShopCard, w: number, art: Container, button: (c: ShopCard, w: number) => Container): Container {
  const c = new Container();
  c.addChild(lightTile(w, ROW_H, 26));
  const disc = new Container();
  disc.addChild(new Graphics().circle(0, 0, 80).fill({ color: P.brass, alpha: 0.18 }), art);
  disc.x = -w / 2 + 110;
  const bw = Math.min(300, w * 0.28);
  const x0 = -w / 2 + 210;
  const tw = w / 2 - bw - 50 - x0;
  const name = fitText(ink(card.title, 42), tw);
  name.anchor.set(0, 0.5);
  // the line wraps (four lines at most) at a size a phone can read; only a longer one shrinks
  const line = balanced(card.line, 30, tw, { fill: P.inkSoft, lineHeight: 36, align: 'left' });
  if (line.height > LINE_MAX_H) line.scale.set(LINE_MAX_H / line.height);
  if (line.width > tw) line.scale.set(Math.min(line.scale.x, tw / line.width));
  line.anchor.set(0, 0);
  // the name and its line as one block, centred in the card
  const block = 50 + line.height;
  name.position.set(x0, -block / 2 + 21);
  line.position.set(x0, -block / 2 + 50);
  const b = button(card, bw);
  b.x = w / 2 - bw / 2 - 30;
  c.addChild(disc, name, line, b);
  if (card.owned) disc.alpha = 0.5;
  return c;
}

/** A tall card for a crystal pack: more gems the bigger it is, its bonus in a red tag. */
function gemCard(card: ShopCard, size: number, w: number, button: (c: ShopCard, w: number) => Container): Container {
  const c = new Container();
  const top = -GEM_H / 2;
  c.addChild(lightTile(w, GEM_H, 26));
  const pile = new Graphics().circle(0, 0, 76).fill({ color: LIGHT.crystal, alpha: 0.16 });
  const spots: [number, number][][] = [[[0, 0]], [[-24, 10], [24, 10], [0, -22]], [[-40, 18], [0, 18], [40, 18], [-20, -16], [20, -16], [0, -46]]];
  for (const [gx, gy] of spots[Math.min(size, 2)]) gem(pile, gx, gy, size === 0 ? 40 : 28);
  pile.y = top + 110;
  const name = fitText(ink(card.title, 36), w - 30);
  name.y = top + 214;
  const line = fitText(ink(card.line, 30, { fill: LIGHT.crystal }), w - 30);
  line.y = name.y + 46;
  const b = button(card, w - 30);
  b.y = GEM_H / 2 - 66;
  c.addChild(pile, name, line, b);
  if (card.tag) {
    const word = ink(card.tag, 28, { fill: P.cream });
    const tw = word.width + 28;
    const tag = new Container();
    tag.addChild(new Graphics().roundRect(-tw / 2, -22, tw, 44, 22).fill(P.red), word);
    word.anchor.set(0.5);
    tag.position.set(w / 2 - tw / 2 - 12, top + 34);
    c.addChild(tag);
  }
  return c;
}

/** A dim cover over the tab with a turning ring, taking every tap while a purchase is open. */
function busyCover(a: Area): Container {
  const c = new Container();
  const dim = new Graphics().rect(a.x, a.y, a.w, a.h).fill({ color: 0x000000, alpha: 0.35 });
  c.eventMode = 'static';
  c.label = 'shopBusy';
  const s = spinner(40);
  s.position.set(a.x + a.w / 2, a.y + a.h / 2);
  c.addChild(dim, s);
  return c;
}
