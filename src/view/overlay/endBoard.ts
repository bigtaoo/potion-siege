// The result board (Overlay's end-of-battle panel), in the result chunk with the rows it is made of,
// out of the main one (game/resultLoad.ts). It builds on the Overlay members open to it.

import { Graphics, Text } from 'pixi.js';
import { t } from '../../i18n';
import { ENDLESS_MILESTONES } from '../../sim/endless';
import type { Reward } from '../../sim/meta';
import { LIGHT, lightPanel } from '../kit';
import type { Overlay } from '../Overlay';
import { CountRoll } from '../reward/countRoll';
import { CardNudge } from './cardNudge';
import { exits } from './endExits';
import { introNote } from './endIntro';
import {
  challengeTrack,
  damageChart,
  endButtons,
  endlessHeader,
  endlessTrack,
  header,
  purse,
  ribbon,
  section,
  statTiles,
  tips,
  type Section,
} from './endRows';
import { EndShow, HOLD, OPEN } from './endShow';
import { starNotes } from './endStars';
import type { EndExtras } from './endTypes';

/** The result on a walnut board: a plate saying won or lost, the wave, kills and time on
 *  parchment, the crystals it earned (with the rewarded ×2) and the first clear, each
 *  potion's share of the damage with the MVP, after a loss the tips for getting stronger,
 *  then the rewarded revive when there is one and Continue (to the home screen). On a wide
 *  screen the damage and the tips stand in a second column. */
export function showEnd(
  o: Overlay,
  won: boolean,
  stats: string,
  reward: Reward,
  onContinue: () => void,
  onRevive: (() => void) | null,
  more: EndExtras,
): void {
  const again = o.ending;
  o.open(0.72, () => showEnd(o, won, stats, reward, onContinue, onRevive, more));
  o.ending = true;
  const W = 900;
  const cw = W - 120;
  const ch = more.challenge;
  const en = more.endless;
  const left: Section[] = [en ? endlessHeader(en) : header(won, ch, more.stars?.stars, more.stars?.hard, more.lostAs), statTiles(stats, cw)];
  if (more.intro) left.push(introNote(cw));
  if (ch) left.push(challengeTrack(ch, cw));
  if (en) left.push(endlessTrack(en, cw));
  left.push(purse(reward, more, cw));
  if (en?.result.record) left.push(section(ribbon(t('endless.record'), W - 200), 110));
  if (en && en.result.milestones > 0) {
    const top = ENDLESS_MILESTONES.filter((s) => en.result.wave >= s.wave).pop();
    left.push(section(ribbon(`${t('endless.milestone', { n: top?.wave ?? en.result.wave })} ${t('reward', { n: en.result.milestones })}`, W - 200), 110));
  }
  if (ch && ch.streakBonus > 0) {
    const line = `${t('challenge.streakBonus', { n: ch.streak })} ${t('reward', { n: ch.streakBonus })}`;
    left.push(section(ribbon(line, W - 200), 110));
  }
  if (reward.firstClear) left.push(section(ribbon(t('firstClear'), W - 200), 120));
  if (reward.chest) left.push(section(ribbon(t('chapter.cleared', { c: reward.chest }), W - 200), 110));
  const opened = [...reward.unlocked, ...(en?.result.unlocked ?? [])];
  for (const kind of opened) left.push(section(ribbon(t('unlockHero', { name: t(`hero.${kind}`) }), W - 200), 110));
  if (more.replayCut) left.push(section(ribbon(t('alchemy.replayCut'), W - 200), 110));
  left.push(...starNotes(more.stars, W - 200, !!more.starsTip));
  const right: Section[] = [];
  if (more.dealt.length > 0) right.push(damageChart(more.dealt, cw));
  const tipRows = more.onTip ? tips(more.onTip, more.dealt, cw, more.tipTabs, more.ready ?? null) : null;
  if (tipRows) right.push(tipRows);
  const ways = more.exits && more.onExit ? exits(more.exits, more.onExit, cw) : null;
  if (ways) right.push(ways);
  const buttons = endButtons(onContinue, onRevive, more.onNext ?? null, more.adBlocked);
  const wide = o.w > o.h && right.length > 0;
  // a short second column (a win's damage alone) takes the wave, kills and time off the first,
  // so the two stand about even and neither leaves half the board empty
  const sum = (col: Section[]): number => col.reduce((a, c) => a + c.h, 0);
  if (wide && sum(right) + left[1].h < sum(left) + buttons.h) right.unshift(...left.splice(1, 1));
  const cols = wide ? [[...left, buttons], right] : [[...left, ...right, buttons]];
  const heights = cols.map(sum);
  const H = Math.max(...heights) + 80;
  const BW = W * cols.length;
  // room for the crest over the board: its top star stands about 130 over the board's top edge,
  // so a tall board (a challenge's track and ribbons) no longer pushes it off the screen
  const box = o.box(BW + 60, H + 280);
  box.y += 10;
  box.addChild(lightPanel(BW, H));
  if (wide) box.addChild(new Graphics().rect(-3, -H / 2 + 40, 6, H - 80).fill(LIGHT.seam));
  cols.forEach((col, i) => {
    const x = (i - (cols.length - 1) / 2) * W;
    // the second column sits in the middle of the board's height
    let y = -H / 2 + (i === 0 ? 0 : (H - heights[i]) / 2);
    for (const sec of col) {
      sec.c.position.set(x, y);
      box.addChild(sec.c);
      y += sec.h;
    }
  });
  // the first time up, the board comes in after the field's last beat; built again, at rest
  const cheer = ch ? ch.result.tier > 0 : en ? en.result.record : won;
  if (!again && o.shade) {
    o.show = new EndShow(o.shade, box, won || !!cheer, cheer, o.w, o.h);
    o.show.sound = (cue) => o.sound(cue);
    o.addChild(o.show);
  }
  // the crystals roll up from 0 as the board opens; after the ×2, from what it showed
  const count = box.getChildByLabel('earnedCount', true);
  const before = o.earned;
  o.earned = reward.crystals;
  if (count instanceof Text && (!again || reward.crystals > before)) {
    const opens = (won || cheer ? HOLD.won : HOLD.lost) + OPEN;
    o.roll = again ? new CountRoll(count, before, reward.crystals) : new CountRoll(count, 0, reward.crystals, opens);
    o.roll.sound = (cue) => o.sound(cue);
  }
  const lit = tipRows?.lit;
  const wait = more.pointWait;
  if (wait != null && lit) {
    // a lost battle's tip to do first: the hand on its arrow
    o.nudge = new CardNudge(tipRows.c.x + cw / 2 - 46, tipRows.c.y + lit.y + 10, wait);
    box.addChild(o.nudge);
  } else if (wait != null) {
    // the hand's fingertip a little below the button's middle, over its words
    o.nudge = new CardNudge(buttons.c.x + buttons.main.x, buttons.c.y + buttons.main.y + 10, wait);
    box.addChild(o.nudge);
  }
}
