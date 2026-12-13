// The result screen's strip at the top: Share (a picture of what the run reached), and on a tower
// run not revived, Challenge friends (send this run to up to 5 of them as a duel). The save and
// the run are taken as the screen comes up, as the board's proof takes them.

import type { Game } from '../app';
import type { Battle } from '../sim/battle';
import { isOn } from '../sim/killSwitch';
import { P } from '../view/kit/palette';
import { takeReplay } from '../sim/replay';
import { socialOf, type Friend, type SocialApi } from './api';
import { whyText } from './friendAdd';
import { factsOf, sharePng } from './shareCard';
import { shareOut } from './shareOut';
import { Sheet } from './sheet';
import { face, hex, inGameFont } from './sheetStyle';
import { loadSocialText, nameOf, st } from './text';

/** The most friends one duel goes to. */
export const MAX_TO = 5;

const CSS = `
.ps-st{position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:10;display:flex;gap:8px;
  font-weight:800;font-size:15px;line-height:1.2;touch-action:manipulation}
.ps-st button{font:inherit;border:2px solid ${hex(P.brass)};border-radius:12px;padding:7px 12px;margin-bottom:4px;cursor:pointer;
  ${face(P.wood, P.woodDark, P.cream, false)}}
.ps-st button:active{transform:translateY(2px);box-shadow:0 2px 0 ${hex(P.woodDark)}}
`;

/** Puts the strip up on a won stage or any tower run (not a daily challenge's or autoplay's), if
 *  the result screen of `b` is still the one on. */
export async function endStrip(g: Game, b: Battle, doc: Document = document): Promise<void> {
  const s = g.session;
  if (!isOn('social') || s.challenge || g.autoplay || (b.result !== 'won' && !s.endless)) return;
  const tower = !!s.endless;
  const week = s.endless?.week ?? '';
  const save = JSON.stringify(g.save);
  const duel = tower && !s.revived;
  const stars = s.stars ? s.stars.stars : null;
  await loadSocialText();
  if (!g.flow.is('result') || s.battle !== b || s.strip) return;
  if (!doc.getElementById('ps-st-css')) {
    const style = doc.createElement('style');
    style.id = 'ps-st-css';
    style.textContent = CSS;
    doc.head.appendChild(style);
  }
  const root = doc.createElement('div');
  root.className = 'ps-st';
  inGameFont(root);
  const button = (text: string, onTap: () => void): HTMLButtonElement => {
    const el = doc.createElement('button');
    el.textContent = text;
    el.onclick = onTap;
    return el;
  };
  root.append(button(`↗ ${st('share')}`, () => void share(g, b, tower, stars)));
  const api = duel ? socialOf(g.platform.leaderboard, g.platform.name) : null;
  if (api) {
    // one run goes out once: sent, its button goes
    const dare = button(`⚔ ${st('challenge')}`, () => void pickFriends(g, api, b, week, save, doc, () => dare.remove()));
    root.append(dare);
  }
  doc.body.appendChild(root);
  s.strip = {
    close: () => {
      root.remove();
      s.strip = null;
    },
  };
}

async function share(g: Game, b: Battle, tower: boolean, stars: number | null): Promise<void> {
  const png = await sharePng(g.app.renderer, factsOf(b, tower, stars, g.save.endless.best));
  if (!png) return;
  const text = tower ? st('shareWave', { n: b.wave }) : st('shareStage', { n: b.setup.stage });
  const how = await shareOut(png, 'potion-siege.png', `${st('game')}: ${text}`, g.platform.name === 'web' || g.platform.name === 'playgama');
  g.analytics.track('share', { how, tower, wave: b.wave, stage: b.setup.stage });
}

/** The picker: the friends, up to MAX_TO ticked, then Send (`sent` once it went out). */
export async function pickFriends(
  g: Game,
  api: SocialApi,
  b: Battle,
  week: string,
  save: string,
  doc: Document = document,
  sent: () => void = () => {},
): Promise<Sheet> {
  const sheet = new Sheet(st('challenge'), () => {}, doc);
  sheet.show([sheet.el('p', 'ps-so-soft', '…')]);
  const list = await api.friends('list');
  if (!list.ok || !list.doc.friends.length) {
    sheet.show([sheet.el('p', '', list.ok ? st('noFriends') : whyText(list.why))]);
    return sheet;
  }
  const picked = new Set<string>();
  const send = sheet.button(st('send'), () => void go(), 'ps-so-go');
  const draw = (): void => {
    send.disabled = !picked.size;
    const rows = list.doc.friends.map((f: Friend) => {
      const on = picked.has(f.tag);
      return sheet.button(`${on ? '☑' : '☐'} ${nameOf(f.name)}`, () => {
        if (on) picked.delete(f.tag);
        else if (picked.size < MAX_TO) picked.add(f.tag);
        draw();
      });
    });
    sheet.show([sheet.el('p', '', st('pick', { n: b.wave })), sheet.row('ps-so-row', ...rows), sheet.row('ps-so-row', send)]);
  };
  const go = async (): Promise<void> => {
    send.disabled = true;
    const res = await api.send([...picked], week, { save, replay: takeReplay(b), wave: b.wave, ticks: b.time });
    if (!res.ok) {
      sheet.toast(whyText(res.why), true);
      send.disabled = false;
      return;
    }
    g.analytics.track('duel_send', { to: picked.size, wave: b.wave });
    sheet.toast(st('sent'));
    sheet.close();
    sent();
  };
  draw();
  return sheet;
}
