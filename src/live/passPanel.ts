// The season pass panel (§4): the season and its countdown, the level with its XP, a row of the
// 30 levels scrolled to the current one (claim on a reached level, claim all), what gives XP, and
// the season's quests with their progress. Where the host sells the paid track, or once it is
// bought (S21), each level shows its paid reward under the free one and the panel its unlock
// button with the host's price. Plain HTML in the social chunk's sheet, in its colours.

import { t, type TextKey } from '../i18n';
import '../i18n/cardsText';
import { countdown } from '../sim/live/liveTime';
import {
  FREE, LEVELS, PAID, PAID_TRACK, paidOwned, questProgress, questsOf, UNLOCK_CLEARED, XP_PER_LEVEL, type PassReward, type PassSave,
} from '../sim/live/pass';
import { seasonEnd } from '../sim/live/season';
import type { Part, Sheet } from '../social/sheet';
import { hex, rgba, scrollbars } from '../social/sheetStyle';
import { P } from '../view/kit/palette';
import { claimPass, countersOf, nowOf, openHome, passView, type LiveHost } from './flow';
import { lt, timeText, type LiveKey } from './text';

const CSS = `
.ps-lv-track{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 10px;scroll-snap-type:x proximity}
.ps-lv-cell{flex:0 0 92px;box-sizing:border-box;border-radius:12px;background:${hex(P.cream)};border:1px solid ${hex(P.paperDark)};
  border-bottom-width:3px;padding:6px;text-align:center;scroll-snap-align:center;font-size:13px;display:flex;flex-direction:column;gap:4px;
  justify-content:space-between}
.ps-lv-cell.ps-lv-now{outline:3px solid ${hex(P.brass)};outline-offset:-1px}
.ps-lv-cell.ps-lv-got{opacity:.55}
.ps-lv-cell b{color:${hex(P.brassDark)};font-size:15px}
.ps-lv-bar{height:12px;border-radius:6px;background:${hex(P.paperDark)};border:2px solid ${hex(P.brassDark)};overflow:hidden}
.ps-lv-bar i{display:block;height:100%;background:${hex(P.green)};box-shadow:inset 0 3px 0 ${rgba(P.gloss, 0.35)}}
.ps-lv-paid{border-top:1px solid ${hex(P.paperDark)};padding-top:4px;color:${hex(P.brassDark)}}
.ps-lv-paid.ps-lv-shut{color:${hex(P.inkSoft)}}
.ps-lv-buy{background:${hex(P.medalFace)};border:2px solid ${hex(P.brass)}}
${scrollbars('.ps-lv-track')}`;

/** A pass reward in words. */
export function rewardName(r: PassReward): string {
  const parts: string[] = [];
  if (r.crystals) parts.push(lt('crystals', { n: r.crystals }));
  if (r.shards) parts.push(lt('shards', { n: r.shards }));
  if (r.chest) parts.push(t(`cards.chest.${r.chest}` as TextKey));
  if (r.badge) parts.push(lt('seasonBadge'));
  if (r.frame) parts.push(lt('seasonFrame'));
  return parts.join(' + ');
}

const has = (bits: number, lv: number) => (bits & (1 << (lv - 1))) !== 0;

export class PassPanel {
  /** The host's price of the paid track: undefined until asked, null where it is not sold. */
  private price: string | null | undefined;
  private buying = false;

  constructor(
    private readonly h: LiveHost,
    readonly sheet: Sheet,
  ) {
    const doc = sheet.doc;
    if (!doc.getElementById('ps-lv-css')) {
      const style = doc.createElement('style');
      style.id = 'ps-lv-css';
      style.textContent = CSS;
      doc.head.appendChild(style);
    }
  }

  render(): void {
    if (!this.sheet.open) return;
    const s = this.sheet;
    const home = openHome(this.h);
    const view = home.pass;
    if (!view) {
      this.sheet.show([s.el('p', '', lt('passLocked', { n: UNLOCK_CLEARED }))], lt('pass'));
      return;
    }
    const { pass, xp, level } = view;
    const head = s.row('ps-so-row', s.el('span', 'ps-so-grow', lt('season', { n: pass.season + 1 })),
      s.el('span', 'ps-so-soft', lt('seasonEnds', { t: timeText(countdown(seasonEnd(pass.season) - home.now)) })));
    const into = xp - (level - 1) * XP_PER_LEVEL;
    const top = level >= LEVELS;
    const xpLine = top ? lt('maxed') : lt('xp', { n: into, max: XP_PER_LEVEL });
    const bar = s.el('div', 'ps-lv-bar');
    const fill = s.el('i');
    fill.setAttribute('style', `width:${top ? 100 : Math.round((100 * into) / XP_PER_LEVEL)}%`);
    bar.append(fill);
    const parts: Part[] = [
      head,
      s.row('ps-so-row', s.el('b', 'ps-so-grow', lt('level', { n: level })), s.el('span', 'ps-so-soft', xpLine)),
      bar,
    ];
    const owned = paidOwned(pass, pass.season);
    const paidRow = this.paidRow(owned);
    if (paidRow) parts.push(paidRow);
    if (view.claimable > 1) parts.push(s.row('ps-so-row', s.button(lt('claimAll'), () => this.claim(0), 'ps-so-go')));
    parts.push(this.track(pass, level, owned, owned || paidRow !== null));
    parts.push(s.el('p', 'ps-so-soft', lt('xpHow')));
    parts.push(s.el('h3', '', lt('quests')));
    const c = countersOf(this.h, nowOf(this.h).live);
    questsOf(pass.season).forEach((q, i) => {
      const pr = questProgress(q, c, pass.snap);
      const done = (pass.quests & (1 << i)) !== 0;
      const alt = q.alt && (pass.snap.cleared ?? 0) >= q.alt.from;
      const name = lt((alt ? `${q.id}Alt` : q.id) as LiveKey, { n: pr.goal });
      const mark = s.el('span', done ? 'ps-so-good' : 'ps-so-soft', done ? '✓' : `${pr.now} / ${pr.goal}`);
      parts.push(s.row('ps-so-row ps-so-card', s.el('span', 'ps-so-grow', name), mark));
    });
    this.sheet.show(parts, lt('pass'));
    const now = this.sheet.body.querySelector?.('.ps-lv-now');
    now?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }

  /** The paid track's line: unlocked, or its unlock button where the host sells it; else null. */
  private paidRow(owned: boolean): HTMLElement | null {
    const s = this.sheet;
    if (!PAID_TRACK) return null;
    if (owned) {
      return s.row('ps-so-row ps-so-card', s.el('span', 'ps-so-grow', lt('paidTrack')), s.el('span', 'ps-so-good', `✓ ${lt('paidOwned')}`));
    }
    if (!this.h.buyPass) return null;
    if (this.price === undefined && this.h.passPrice) {
      this.price = null;
      void this.h.passPrice().then((p) => {
        this.price = p;
        this.render();
      });
    }
    const card = s.el('div', 'ps-so-card ps-lv-buy');
    const go = s.button(lt('paidBuy', { p: this.price ?? '…' }), () => void this.buy(), 'ps-so-go');
    go.disabled = this.buying || !this.price;
    const line = lt('paidLine', { c: PAID[0].crystals ?? 0, s: PAID.find((r) => r.shards)?.shards ?? 0 });
    card.append(s.row('ps-so-row', s.el('b', 'ps-so-grow', lt('paidTrack')), go), s.el('span', 'ps-so-soft', line));
    return card;
  }

  private async buy(): Promise<void> {
    if (this.buying || !this.h.buyPass) return;
    this.buying = true;
    this.render();
    let note: string | null = null;
    try {
      note = await this.h.buyPass();
    } finally {
      this.buying = false;
    }
    if (note) this.sheet.toast(note);
    this.render();
  }

  private track(pass: PassSave, level: number, owned: boolean, paidShown: boolean): HTMLElement {
    const s = this.sheet;
    const row = s.el('div', 'ps-lv-track');
    for (let lv = 1; lv <= LEVELS; lv++) {
      const claimed = has(pass.got, lv) && (!owned || has(pass.pgot ?? 0, lv));
      const cls = `ps-lv-cell${lv === level ? ' ps-lv-now' : ''}${claimed ? ' ps-lv-got' : ''}`;
      const cell = s.el('div', cls);
      cell.append(s.el('b', '', String(lv)), s.el('span', '', rewardName(FREE[lv - 1])));
      const paid = `${owned ? '' : '🔒 '}${rewardName(PAID[lv - 1])}`;
      if (paidShown) cell.append(s.el('span', owned ? 'ps-lv-paid' : 'ps-lv-paid ps-lv-shut', paid));
      if (claimed) cell.append(s.el('span', 'ps-so-soft', lt('claimed')));
      else if (lv <= level) cell.append(s.button(lt('claim'), () => this.claim(lv), 'ps-so-go'));
      row.append(cell);
    }
    return row;
  }

  private claim(lv: number): void {
    const got = claimPass(this.h, lv);
    if (got.length > 0) this.sheet.toast(got.map(rewardName).join(', '));
    this.render();
  }
}

/** Opens the pass panel over the home screen. */
export function openPassPanel(h: LiveHost, sheet: Sheet): PassPanel {
  const panel = new PassPanel(h, sheet);
  panel.render();
  return panel;
}

/** The pass as the home screen's medal shows it: the level and the levels to claim, or nothing. */
export function passMedal(h: LiveHost): { level: number; claimable: number } | null {
  const { live } = nowOf(h);
  if (!live.pass || !h.passOn()) return null;
  const v = passView(live.pass, countersOf(h, live));
  return { level: v.level, claimable: v.claimable };
}
