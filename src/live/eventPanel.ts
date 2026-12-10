// The events panel (§4): for each event shown, its name and time left, what kind of battle it is,
// the coins in hand, the start button with the battles that still pay today, and the shop with
// each line's price and what is left to buy. Buying hands the line out at once; chests wait for
// the home screen. Plain HTML in the social chunk's sheet.

import { t, type TextKey } from '../i18n';
import '../i18n/cardsText';
import { paidLeft, phaseOf, spanOf, type EvRec, type LiveEvent, type ShopLine } from '../sim/live/events';
import { countdown } from '../sim/live/liveTime';
import type { Part, Sheet } from '../social/sheet';
import { buy, openHome, type BuyWhy, type LiveHost } from './flow';
import { lt, timeText, type LiveKey } from './text';

/** What the panel needs besides the host: starting a battle of an event. */
export interface EventPanelHost extends LiveHost {
  play(e: LiveEvent): void;
}

/** The time line under an event's name: until it starts, until it ends, or until its shop closes. */
export function timeLine(e: LiveEvent, now: number): string {
  const span = spanOf(e);
  if (now < span.from) return lt('soon', { t: timeText(countdown(span.from - now)) });
  if (now < span.to) return lt('left', { t: timeText(countdown(span.to - now)) });
  return lt('shopOnly', { t: timeText(countdown(span.closes - now)) });
}

/** What kind of battle it is, in a line. */
export function kindLine(e: LiveEvent): string {
  const p = e.params as Record<string, unknown>;
  if (e.kind === 'lineup') {
    const heroes = (p.heroes as string[]).map((k) => t(`hero.${k}` as TextKey)).join(' · ');
    return `${lt('kindLineup', { n: Number(p.level) })}: ${heroes}`;
  }
  if (e.kind === 'tower') {
    const rules = (p.rules as string[]).map((r) => t(`challenge.mod.${r}.name` as TextKey)).join(' · ');
    return `${lt('kindTower', { n: Number(p.floors) })}: ${rules}`;
  }
  return lt('kindRush', { n: Number(p.waves) });
}

/** A shop line's goods in words. */
export function lineName(line: ShopLine): string {
  if (line.item === 'crystals') return lt('crystals', { n: line.n });
  if (line.item === 'shards') return lt('shards', { n: line.n });
  if (line.item === 'badge') return lt('badge');
  const name = t(`cards.chest.${line.item}` as TextKey);
  return line.n > 1 ? `${name} ×${line.n}` : name;
}

const WHY: Record<BuyWhy, LiveKey> = { closed: 'shut', sold: 'soldOut', coins: 'needCoins', item: 'shut', gone: 'shut' };

export class EventPanel {
  constructor(
    private readonly h: EventPanelHost,
    readonly sheet: Sheet,
  ) {}

  /** Draws every event the home screen shows; closes the sheet when none is left. */
  render(): void {
    if (!this.sheet.open) return;
    const home = openHome(this.h);
    if (home.events.length === 0) {
      this.sheet.close();
      return;
    }
    const parts: Part[] = [];
    for (const { e, rec } of home.events) parts.push(...this.event(e, rec, home.now));
    this.sheet.show(parts, lt('events'));
  }

  private event(e: LiveEvent, rec: EvRec | undefined, now: number): Part[] {
    const s = this.sheet;
    const coins = rec?.coins ?? 0;
    const head = s.row('ps-so-row', s.el('h3', 'ps-so-grow', lt(e.name as LiveKey)), s.el('span', 'ps-so-soft', timeLine(e, now)));
    const out: Part[] = [head, s.el('p', 'ps-so-soft', kindLine(e))];
    const go = s.row('ps-so-row', s.el('span', 'ps-so-grow ps-so-good', lt('coins', { n: coins })));
    if (phaseOf(e, now) === 'live') {
      const cleared = this.h.cleared();
      const start = s.button(lt('start'), () => {
        this.sheet.close();
        this.h.play(e);
      }, 'ps-so-go');
      start.disabled = cleared < e.minCleared;
      go.append(start);
      out.push(go);
      const left = paidLeft(e, rec, now);
      const note = cleared < e.minCleared ? lt('locked', { n: e.minCleared }) : left > 0 ? lt('paidLeft', { n: left }) : lt('noPaid');
      out.push(s.el('p', 'ps-so-soft', note));
    } else out.push(go);
    if (rec && rec.best > 0) out.push(s.el('p', 'ps-so-soft', lt('best', { n: rec.best })));
    out.push(s.el('h3', '', lt('shop')));
    e.shop.forEach((line, i) => out.push(this.line(e, line, i, rec?.buy[i] ?? 0, coins, now)));
    return out;
  }

  private line(e: LiveEvent, line: ShopLine, i: number, bought: number, coins: number, now: number): HTMLElement {
    const s = this.sheet;
    const left = line.limit - bought;
    const open = now < spanOf(e).closes && now >= spanOf(e).from;
    const label = left > 0 ? lt('buyLeft', { n: left }) : lt('soldOut');
    const b = s.button(lt('coins', { n: line.price }), () => this.buy(e, i));
    b.disabled = !open || left <= 0 || coins < line.price;
    return s.row('ps-so-row ps-so-card', s.el('span', 'ps-so-grow', lineName(line)), s.el('span', 'ps-so-soft', label), b);
  }

  private buy(e: LiveEvent, i: number): void {
    const got = buy(this.h, e.id, i);
    if ('why' in got) this.sheet.toast(lt(WHY[got.why]), true);
    else this.sheet.toast(`${lt('bought')}: ${lineName(got.line)}`);
    this.render();
  }
}

/** Opens the events panel over the home screen. */
export function openEventPanel(h: EventPanelHost, sheet: Sheet): EventPanel {
  const panel = new EventPanel(h, sheet);
  const home = openHome(h);
  for (const { e } of home.events) h.track('event_open', { ev: e.id });
  panel.render();
  return panel;
}
