// Full-screen panels over the battle: the title, the skill pick and the end of a battle.
// The skill cards are in overlay/skillCard.ts, the result board's rows in overlay/endRows.ts.

import { Container, Graphics, Text } from 'pixi.js';
import { t } from '../i18n';
import { ENDLESS_MILESTONES } from '../sim/endless';
import type { Reward } from '../sim/meta';
import type { SkillId, SkillLevels } from '../sim/skills';
import { LIGHT, lightPanel, plate, tappable } from './kit';
import { COLORS, label } from './ui';
import { DESIGN_H, DESIGN_W } from './viewport';
import { adButton } from './overlay/adButton';
import { exits } from './overlay/endExits';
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
} from './overlay/endRows';
import type { EndExtras } from './overlay/endTypes';
import { CardNudge, topTag } from './overlay/cardNudge';
import { starNotes } from './overlay/endStars';
import { skillCard } from './overlay/skillCard';
import { catalystCard } from './overlay/catalystCard';
import { catalystCount, type CatalystId } from '../sim/tower';
import { cardLook } from './overlay/cardFit';
import { EndShow, HOLD, OPEN } from './overlay/endShow';
import { CountRoll } from './reward/countRoll';
import type { RewardCue } from './reward/show';
import { introNote } from './overlay/endIntro';

/** The skill pick's box, centred on the page (shrunk to fit), which the tutorial keeps clear of. */
export const SKILL_BOX = { w: 1060, h: 1080 };

/** Laid out on the whole screen (see fitMenu): `w` x `h` page units, at least 1080x1920 on a
 *  phone and 1920x1080 on a wide screen, built again when the page size changes. */
export class Overlay extends Container {
  private w = DESIGN_W;
  private h = DESIGN_H;
  /** Builds the panel that is up again, for a new page size. */
  private redo: (() => void) | null = null;
  /** The hand over the suggested skill card, while the pick is up. */
  private nudge: CardNudge | null = null;
  /** The dimmed page under the panel that is up. */
  private shade: Graphics | null = null;
  /** The result board coming up (overlay/endShow.ts), until it stands at rest. */
  private show: EndShow | null = null;
  /** The crystals earned rolling up on the board (view/reward/countRoll.ts), and how many the
   *  board last showed, so the ×2's rebuild rolls from there. */
  private roll: CountRoll | null = null;
  private earned = 0;
  /** Called with the board's cues: each star landing, the crystals rolling (game/rewardFlow.ts). */
  sound: (cue: RewardCue) => void = () => {};
  /** Whether the panel up is the result board, so a rebuild of it comes up at rest. */
  private ending = false;
  /** A card up for a few seconds (showCard): the seconds it has left and what its close does. */
  private card: { left: number; close: (tapped: boolean) => void } | null = null;
  /** The line under the cards on battle 3's first pick, once (game/battleTips.ts). */
  pickTip: (() => string) | null = null;

  constructor() {
    super();
    this.visible = false;
  }

  /** A new page size: the panel that is up is laid out again. */
  layout(w: number, h: number): void {
    if (Math.abs(w - this.w) < 1 && Math.abs(h - this.h) < 1) return;
    this.w = w;
    this.h = h;
    this.redo?.();
  }

  /** The panel that is up, built again as it is (the rest of the art came in). */
  rebuild(): void {
    this.redo?.();
  }

  hide(): void {
    this.visible = false;
    this.redo = null;
    this.nudge = null;
    this.show = null;
    this.roll = null;
    this.ending = false;
    this.card = null;
    this.removeChildren().forEach((c) => c.destroy({ children: true }));
  }

  private open(dim: number, redo: () => void): void {
    this.hide();
    this.visible = true;
    this.redo = redo;
    const shade = new Graphics().rect(0, 0, this.w, this.h).fill({ color: COLORS.dim, alpha: dim });
    shade.eventMode = 'static'; // swallow taps meant for the board
    // a tap beside the board (or on its face) lands the board's show at once
    shade.on('pointerdown', () => this.land());
    this.addChild(shade);
    this.shade = shade;
  }

  /** A box centred on the page for content `w` x `h` across (centred on the box's origin),
   *  shrunk when the page is smaller than that. */
  private box(w: number, h: number): Container {
    const box = new Container();
    box.position.set(this.w / 2, this.h / 2);
    box.scale.set(Math.min(1, (this.w - 40) / w, (this.h - 40) / h));
    this.addChild(box);
    return box;
  }

  /** The hand over the suggested card, or the result's way on, taps on. */
  tick(dt: number): void {
    if (this.card && (this.card.left -= dt) <= 0) this.closeCard(false);
    if (this.nudge && !this.nudge.destroyed) this.nudge.update(dt);
    if (this.show) {
      this.show.update(dt);
      if (this.show.done) this.show = null;
    }
    if (this.roll) {
      this.roll.update(dt);
      if (this.roll.done) this.roll = null;
    }
  }

  /** The result board's show and its count put at rest: a tap skips them. */
  land(): void {
    this.show?.finish();
    this.show = null;
    this.roll?.finish();
    this.roll = null;
  }

  /** A card over the page (a chapter's, overlay/chapterCard.ts) that a tap anywhere or `secs`
   *  seconds take down, then `onClose` says which did. */
  showCard(build: () => { c: Container; w: number; h: number }, secs: number, onClose: (tapped: boolean) => void): void {
    this.open(0.6, () => this.showCard(build, this.card?.left ?? secs, onClose));
    const { c, w, h } = build();
    // room for a plate over the top edge
    const box = this.box(w + 40, h + 120);
    box.y += 30;
    box.eventMode = 'none'; // a tap goes through to the shade
    box.addChild(c);
    this.card = { left: secs, close: onClose };
    this.shade?.on('pointertap', () => this.closeCard(true));
  }

  private closeCard(tapped: boolean): void {
    const close = this.card?.close;
    this.hide();
    close?.(tapped);
  }

  /** The tower's pick of three catalysts (sim/tower.ts); `held` the climb's so far. */
  showCatalysts(choices: readonly CatalystId[], held: readonly CatalystId[], onPick: (id: CatalystId) => void): void {
    this.open(0.7, () => this.showCatalysts(choices, held, onPick));
    const box = this.box(SKILL_BOX.w, SKILL_BOX.h);
    const head = plate(t('alchemy.catalyst.title'), 54, 520, 'brass', SKILL_BOX.w - 120);
    head.y = -450;
    box.addChild(head);
    choices.forEach((id, i) => {
      const card = catalystCard(id, catalystCount(held, id));
      card.x = (i - (choices.length - 1) / 2) * 340;
      tappable(card, () => onPick(id));
      box.addChild(card);
    });
  }

  /** Three tall cards side by side, and under them the rewarded refresh when `onReroll` is
   *  given. `levels` says how far each skill has been taken. In the first battles the card at
   *  index `top` carries the "推荐" tag and, left alone, a hand tapping it. */
  showSkills(choices: SkillId[], levels: SkillLevels, title: string, onPick: (id: SkillId) => void, onReroll: (() => void) | null, top: number | null = null): void {
    this.open(0.7, () => this.showSkills(choices, levels, title, onPick, onReroll, top));
    const box = this.box(SKILL_BOX.w, SKILL_BOX.h);
    const head = plate(title, 54, 520, 'brass', SKILL_BOX.w - 120);
    head.y = -450;
    box.addChild(head);
    const gap = 340;
    // one size for every name and one for every description across the row
    const look = cardLook(choices);
    choices.forEach((id, i) => {
      const card = skillCard(id, levels[id], look);
      card.x = (i - (choices.length - 1) / 2) * gap;
      tappable(card, () => onPick(id));
      if (i === top) {
        const tag = topTag();
        tag.y = -320;
        card.addChild(tag);
      }
      box.addChild(card);
    });
    if (top !== null && top < choices.length) {
      this.nudge = new CardNudge((top - (choices.length - 1) / 2) * gap, 215); // on the pips, clear of the text
      box.addChild(this.nudge);
      if (this.pickTip) {
        const tip = label(this.pickTip(), 36, { wordWrap: true, wordWrapWidth: SKILL_BOX.w - 120, align: 'center' });
        tip.anchor.set(0.5);
        tip.y = 365; // between the cards and the refresh
        box.addChild(tip);
      }
    }
    if (onReroll) {
      const b = adButton(t('reroll'), 440, 130, 'purple', onReroll, 50);
      b.y = 460;
      box.addChild(b);
    }
  }

  /** The result on a walnut board: a plate saying won or lost, the wave, kills and time on
   *  parchment, the crystals it earned (with the rewarded ×2) and the first clear, each
   *  potion's share of the damage with the MVP, after a loss the tips for getting stronger,
   *  then the rewarded revive when there is one and Continue (to the home screen). On a wide
   *  screen the damage and the tips stand in a second column. */
  showEnd(won: boolean, stats: string, reward: Reward, onContinue: () => void, onRevive: (() => void) | null, more: EndExtras): void {
    const again = this.ending;
    this.open(0.72, () => this.showEnd(won, stats, reward, onContinue, onRevive, more));
    this.ending = true;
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
    if (ch && ch.streakBonus > 0) left.push(section(ribbon(`${t('challenge.streakBonus', { n: ch.streak })} ${t('reward', { n: ch.streakBonus })}`, W - 200), 110));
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
    const wide = this.w > this.h && right.length > 0;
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
    const box = this.box(BW + 60, H + 280);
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
    if (!again && this.shade) {
      this.show = new EndShow(this.shade, box, won || !!cheer, cheer, this.w, this.h);
      this.show.sound = (cue) => this.sound(cue);
      this.addChild(this.show);
    }
    // the crystals roll up from 0 as the board opens; after the ×2, from what it showed
    const count = box.getChildByLabel('earnedCount', true);
    const before = this.earned;
    this.earned = reward.crystals;
    if (count instanceof Text && (!again || reward.crystals > before)) {
      const opens = (won || cheer ? HOLD.won : HOLD.lost) + OPEN;
      this.roll = again ? new CountRoll(count, before, reward.crystals) : new CountRoll(count, 0, reward.crystals, opens);
      this.roll.sound = (cue) => this.sound(cue);
    }
    const lit = tipRows?.lit;
    const wait = more.pointWait;
    if (wait != null && lit) {
      // a lost battle's tip to do first: the hand on its arrow
      this.nudge = new CardNudge(tipRows.c.x + cw / 2 - 46, tipRows.c.y + lit.y + 10, wait);
      box.addChild(this.nudge);
    } else if (wait != null) {
      // the hand's fingertip a little below the button's middle, over its words
      this.nudge = new CardNudge(buttons.c.x + buttons.main.x, buttons.c.y + buttons.main.y + 10, wait);
      box.addChild(this.nudge);
    }
  }
}
