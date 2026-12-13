// Full-screen panels over the battle: the title, the skill pick and the end of a battle.
// The skill cards are in overlay/skillCard.ts; the result board (overlay/endBoard.ts, its rows in
// overlay/endRows.ts) is in the result chunk, out of the main one (game/resultLoad.ts), and builds
// itself on the members below that are open to it.

import { Container, Graphics } from 'pixi.js';
import { t } from '../i18n';
import type { SkillId, SkillLevels } from '../sim/skills';
import { plate, tappable } from './kit';
import { COLORS, label } from './ui';
import { DESIGN_H, DESIGN_W } from './viewport';
import { adButton } from './overlay/adButton';
import { CardNudge, topTag } from './overlay/cardNudge';
import { skillCard } from './overlay/skillCard';
import { catalystCard } from './overlay/catalystCard';
import { catalystCount, type CatalystId } from '../sim/tower';
import { cardLook } from './overlay/cardFit';
import type { EndShow } from './overlay/endShow';
import type { CountRoll } from './reward/countRoll';
import type { RewardCue } from './reward/show';

/** The skill pick's box, centred on the page (shrunk to fit), which the tutorial keeps clear of. */
export const SKILL_BOX = { w: 1060, h: 1080 };

/** Laid out on the whole screen (see fitMenu): `w` x `h` page units, at least 1080x1920 on a
 *  phone and 1920x1080 on a wide screen, built again when the page size changes. */
export class Overlay extends Container {
  /** The page's size; the members from here to `card` are open to the result board (overlay/endBoard.ts). */
  w = DESIGN_W;
  h = DESIGN_H;
  /** Builds the panel that is up again, for a new page size. */
  private redo: (() => void) | null = null;
  /** The hand over the suggested skill card, while the pick is up. */
  nudge: CardNudge | null = null;
  /** The dimmed page under the panel that is up. */
  shade: Graphics | null = null;
  /** The result board coming up (overlay/endShow.ts), until it stands at rest. */
  show: EndShow | null = null;
  /** The crystals earned rolling up on the board (view/reward/countRoll.ts), and how many the
   *  board last showed, so the ×2's rebuild rolls from there. */
  roll: CountRoll | null = null;
  earned = 0;
  /** Called with the board's cues: each star landing, the crystals rolling (game/rewardFlow.ts). */
  sound: (cue: RewardCue) => void = () => {};
  /** Whether the panel up is the result board, so a rebuild of it comes up at rest. */
  ending = false;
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

  open(dim: number, redo: () => void): void {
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
  box(w: number, h: number): Container {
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
}
