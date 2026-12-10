// The season pass panel (§4): the season and its countdown, the level with its XP, a row of the
// 30 levels scrolled to the current one (claim on a reached level, claim all), what gives XP, and
// the season's quests with their progress. The free track only: no paid row while PAID_TRACK is
// false (§3.4). Plain HTML in the social chunk's sheet.

import { t, type TextKey } from '../i18n';
import '../i18n/cardsText';
import { countdown } from '../sim/live/liveTime';
import { FREE, LEVELS, questProgress, questsOf, UNLOCK_CLEARED, XP_PER_LEVEL, type PassReward } from '../sim/live/pass';
import { seasonEnd } from '../sim/live/season';
import type { Part, Sheet } from '../social/sheet';
import { claimPass, countersOf, nowOf, openHome, passView, type LiveHost } from './flow';
import { lt, timeText, type LiveKey } from './text';

const CSS = `
.ps-lv-track{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px;scroll-snap-type:x proximity}
.ps-lv-cell{flex:0 0 92px;box-sizing:border-box;border-radius:12px;background:#1b2f45;padding:6px;text-align:center;
  scroll-snap-align:center;font-size:13px;display:flex;flex-direction:column;gap:4px;justify-content:space-between}
.ps-lv-cell.ps-lv-now{outline:2px solid #ffcf3f}
.ps-lv-cell.ps-lv-got{opacity:.55}
.ps-lv-cell b{color:#ffcf3f;font-size:15px}
.ps-lv-bar{height:10px;border-radius:5px;background:#1b2f45;overflow:hidden}
.ps-lv-bar i{display:block;height:100%;background:#2f9e5b}
`;

/** A pass reward in words. */
export function rewardName(r: PassReward): string {
  const parts: string[] = [];
  if (r.crystals) parts.push(lt('crystals', { n: r.crystals }));
  if (r.shards) parts.push(lt('shards', { n: r.shards }));
  if (r.chest) parts.push(t(`cards.chest.${r.chest}` as TextKey));
  if (r.badge) parts.push(lt('seasonBadge'));
  return parts.join(' + ');
}

export class PassPanel {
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
    if (view.claimable > 1) parts.push(s.row('ps-so-row', s.button(lt('claimAll'), () => this.claim(0), 'ps-so-go')));
    parts.push(this.track(pass.got, level));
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

  private track(got: number, level: number): HTMLElement {
    const s = this.sheet;
    const row = s.el('div', 'ps-lv-track');
    for (let lv = 1; lv <= LEVELS; lv++) {
      const claimed = (got & (1 << (lv - 1))) !== 0;
      const cls = `ps-lv-cell${lv === level ? ' ps-lv-now' : ''}${claimed ? ' ps-lv-got' : ''}`;
      const cell = s.el('div', cls);
      cell.append(s.el('b', '', String(lv)), s.el('span', '', rewardName(FREE[lv - 1])));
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
