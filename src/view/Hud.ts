// The battle's heads-up display: wave, gold and the pause button at the top, the upgrade and summon buttons on
// either side of the commander at the bottom.

import { Container, Graphics } from 'pixi.js';
import { t } from '../i18n';
import { slotCenter, type Battle } from '../sim/battle';
import type { ModifierId } from '../sim/challenge';
import { mergeablePair } from '../sim/tutorial';
import type { BattleEvent, HeroKind } from '../sim/types';
import { waveCount } from '../sim/waves';
import { COIN_TARGET } from './battleView/killFx';
import { Bump, medal, numeral, P, tappable } from './kit';
import { BoardNudge } from './boardNudge';
import { HudButton } from './hudButton';
import { buttonFill, drawFill } from './buttonFill';
import { BAND_GAP, BAND_RIGHT, bandSpots, flowWords, type BandSpots } from './hudLand';
import { clearWords } from './hudUpright';
import { HintBox } from './hudHint';
import { MOD_CHIP, ModChips } from './hudMods';
import { HudPlates } from './hudPlates';
import { WaveNews } from './hudWaveNews';
import type { NextMove } from './nextMove';
import { SpeedButton } from './speedButton';
import { nextSpeed, type Speed } from '../sim/battleSpeed';
import { summonLook, upgradeLook } from './summonPrice';
import { label } from './ui';
import { ARMY_VIEW } from './armyView';
import { DESIGN_H, DESIGN_W } from './viewport';
import { BAND_BUTTON } from './wideLayout';

const BUTTON = { w: 320, h: 150, y: DESIGN_H - 120 };
export { VETERAN_MERGES } from './boardNudge';

export class Hud extends Container {
  private readonly plates = new HudPlates();
  private readonly coin = new Graphics();
  private readonly waveText = label('', 56, numeral(56));
  private readonly stageText = label('', 44, { fill: P.gold, ...numeral(44) });
  private readonly goldText = label('', 56, { fill: P.gold, ...numeral(56) });
  /** The gold and the wave bump as they change. */
  private readonly goldBump = new Bump();
  private readonly waveBump = new Bump();
  /** The opening hint as a banner, under the wave line (hudHint.ts). */
  private readonly hintBox = new HintBox();
  /** The wave banner, the newcomer's line and a new boss's card (hudWaveNews.ts). */
  private readonly news = new WaveNews();
  /** In a daily challenge, its modifiers as chips under the stage. */
  private readonly mods = new ModChips();
  private readonly summonButton: HudButton;
  private readonly upgradeButton: HudButton;
  /** The buttons' size: smaller in the band under a field turned on its side. */
  private buttonScale = 1;
  /** Under each, the bar of the gold coming in toward a darkened button's price (buttonFill.ts). */
  private readonly summonFill = new Graphics();
  private readonly upgradeFill = new Graphics();
  /** Top right, the stage line to its left: opens the pause panel. */
  private readonly pauseButton: Container;
  /** Under the pause button, past the first battle: ×1, ×2, ×3 (sim/battleSpeed.ts). */
  private readonly speedButton: SpeedButton;
  /** The speed button shows in this battle (offerSpeed); `speed`: where the player set it. */
  private hurry = false;
  speed: Speed = 1;
  /** The small words' growth on a small board (see textBoost). */
  private boost = 1;
  /** 1 as a coin of a kill lands on the counter, settling back to 0 (coinLanded). */
  private coinPop = 0;
  private battle: Battle | null = null;
  /** Off while the tutorial does the explaining. */
  hint = true;
  /** Stage 1's boss gets the new-enemy card too, once (game/battleTips.ts). */
  firstBoss = false;
  /** The summon button's shake after a tap on it while grey. */
  private shake = 0;
  /** The design y of the band under a field turned on its side, where the gold and buttons go. */
  private band: number | null = null;
  /** The band's spots while the field is on its side, and where the summon button rests. */
  private spots: BandSpots | null = null;
  private summonX = DESIGN_W - 190;
  /** The battle view, to find the cells on a field turned on its side. */
  field: Container | null = null;
  /** The tutorial points at 召唤: the button swells and settles, so the eye finds it. */
  pulse = false;
  private pulseTime = 0;
  /** The board's own pointing hand, rings and arc (boardNudge.ts), and who else holds a hand. */
  readonly guide = new BoardNudge({
    button: (which) => (which === 'summon' ? this.summonButton : this.upgradeButton).tapPoint,
    cell: (slot) => {
      const field = this.turned();
      return field ? this.toLocal(field.toGlobal(slotCenter(slot))) : slotCenter(slot);
    },
    turned: () => this.turned() !== null,
  });
  /** The hand at the next move when the grid is not full (nextMove.ts); its `onHint` reports the idle hand. */
  get next(): NextMove {
    return this.guide.next;
  }
  /** The full-grid pointer on the board; off while the tutorial points at things itself. */
  get nudge(): boolean {
    return this.guide.on;
  }
  set nudge(on: boolean) {
    this.guide.on = on;
  }
  /** Past VETERAN_MERGES: the pointer later and no plate. */
  get veteran(): boolean {
    return this.guide.veteran;
  }
  set veteran(v: boolean) {
    this.guide.veteran = v;
  }
  /** The settings' hints switch: the hand at the next move when idle, past the early battles. */
  get hints(): boolean {
    return this.guide.hints;
  }
  set hints(on: boolean) {
    this.guide.hints = on;
  }

  constructor(onSummon: () => void, onUpgrade: () => void, onPause: () => void) {
    super();
    this.speedButton = new SpeedButton(() => this.faster());
    this.speedButton.position.set(DESIGN_W - 62, 172);
    this.pauseButton = tappable(new Container(), onPause);
    this.pauseButton.label = 'pause';
    this.pauseButton.position.set(DESIGN_W - 62, 62);
    this.pauseButton.addChild(medal(44), new Graphics().roundRect(-15, -17, 11, 34, 3).roundRect(4, -17, 11, 34, 3).fill(P.cream).stroke({ width: 4, color: P.line }));
    this.upgradeButton = new HudButton(BUTTON.w, BUTTON.h, 'violet', onUpgrade);
    this.upgradeButton.position.set(190, BUTTON.y);
    this.summonButton = new HudButton(BUTTON.w, BUTTON.h, 'green', onSummon, 46, () => this.blocked());
    this.summonButton.position.set(DESIGN_W - 190, BUTTON.y);
    this.summonButton.addChild(this.summonFill);
    this.upgradeButton.addChild(this.upgradeFill);
    this.waveText.position.set(DESIGN_W / 2, 60);
    this.stageText.anchor.set(1, 0.5);
    this.stageText.position.set(DESIGN_W - 125, 60);
    this.coin.circle(90, 60, 26).fill(P.gold).stroke({ width: 5, color: P.line });
    this.coin.circle(83, 53, 8).fill(P.goldLight);
    this.goldText.anchor.set(0, 0.5);
    this.goldText.position.set(130, 60);
    this.addChild(this.plates, this.coin, this.waveText, this.stageText, this.goldText, this.hintBox, this.news, this.mods);
    const { rings, arc, hand } = this.guide;
    this.addChild(rings, arc, this.upgradeButton, this.summonButton, this.pauseButton, this.speedButton, hand);
  }

  /** Lays the HUD out for the screen: `band` is the design y of the band under a field turned on
   *  its side (wideLayout.ts), where the gold and the buttons go, or null on the upright board. */
  place(band: number | null): void {
    if (band === this.band) return;
    this.band = band;
    const y = band ?? BUTTON.y;
    this.upgradeButton.position.set(190, y);
    this.summonButton.position.set((this.summonX = DESIGN_W - 190), y);
    this.upgradeButton.scale.set((this.buttonScale = band === null ? 1 : BAND_BUTTON));
    // the challenge's chips: under the stage upright, else in the board's free top right corner
    this.mods.place((band === null ? DESIGN_W : BAND_RIGHT) - MOD_CHIP.right, band === null ? MOD_CHIP.top : MOD_CHIP.landTop);
    // on the band the words run on from the left; upright the wave is centred, the stage right
    this.waveText.anchor.set(band === null ? 0.5 : 0, 0.5);
    this.stageText.anchor.set(band === null ? 1 : 0, 0.5);
    this.legible(this.boost, true);
  }

  /** Where the coin's centre is: top left of the board, or left of the buttons in the band. */
  coinAt(): { x: number; y: number } {
    return this.spots?.coin ?? { x: 90, y: 60 * Math.min(this.boost, 1.25) };
  }

  /** The gold at the top line's size; in the band a long sum narrows to stop short of the upgrade button. */
  private fitGold(bump = 1): void {
    const top = Math.min(this.boost, 1.25) * bump;
    this.goldText.scale.set(top);
    if (this.band === null) return;
    const room = 300 * top;
    if (this.goldText.width > room) this.goldText.scale.set((top * room) / this.goldText.width);
  }

  /** A new battle: at ×1, with the speed button if `hurry` (sim/battleSpeed.ts canHurry);
   *  `early`, one of the player's first (nudges.ts topPick). */
  offerSpeed(hurry: boolean, early = false): void {
    this.guide.early = early;
    this.hurry = hurry;
    this.speed = 1;
    // the hint's plate keeps clear of the button upright; on the band the button is far from it
    this.hintBox.clearOf(hurry && this.band === null);
  }

  /** The speed button's tap (or the keyboard's): the next speed, while the button shows; whether
   *  it stepped. */
  faster(): boolean {
    if (!this.hurry || !this.battle || this.battle.result) return false;
    this.speed = nextSpeed(this.speed);
    return true;
  }

  /** A desktop key's tap on a battle button (game/keys.ts), refused just where a tap is: only
   *  while the button shows, and the button's own state still decides. */
  press(which: 'summon' | 'upgrade' | 'pause'): void {
    const b = which === 'summon' ? this.summonButton : which === 'upgrade' ? this.upgradeButton : this.pauseButton;
    if (this.visible && b.visible) b.emit('pointertap', { stopPropagation() {} } as never);
  }

  attach(battle: Battle): void {
    this.battle = battle;
    this.guide.reset(battle);
    this.news.reset();
    this.stageText.text = battle.setup.endless ? t('endless.title') : t('stage', { n: battle.setup.stage });
    this.mods.show([], null);
    this.shake = 0;
  }

  /** Grows the small words for a small board; the hint wraps narrower to stay on it. */
  legible(k: number, force = false): void {
    if (k === this.boost && !force) return;
    this.boost = k;
    const top = Math.min(k, 1.25);
    this.waveText.scale.set(top);
    this.stageText.scale.set(top);
    this.pauseButton.scale.set(top);
    this.speedButton.scale.set(top);
    this.summonButton.legible(k);
    this.upgradeButton.legible(k);
    const s = (this.spots = this.band === null ? null : bandSpots(this.band, top, BUTTON.w * BAND_BUTTON));
    if (s) {
      this.pauseButton.position.set(s.pause, s.coin.y);
      this.speedButton.position.set(s.speed, s.coin.y);
      this.upgradeButton.x = s.upgrade;
      this.summonX = s.summon;
      this.waveText.y = this.stageText.y = s.coin.y;
    } else {
      this.pauseButton.position.set(DESIGN_W - 62 * top, 62 * top);
      this.speedButton.position.set(DESIGN_W - 62 * top, 172 * top);
      this.waveText.position.set(DESIGN_W / 2, 60);
      this.stageText.position.set(DESIGN_W - 125 * top, 60);
    }
    const coin = this.coinAt();
    this.goldText.position.set(coin.x + 40 + (top - 1) * 30, coin.y);
    this.fitGold();
    // the coins fly in the view's own units, which a field turned on its side turns with it
    COIN_TARGET.x = this.band === null ? coin.x : coin.y;
    COIN_TARGET.y = this.band === null ? coin.y : DESIGN_H - (coin.x + this.x);
    this.sizeCoin();
    this.hintBox.legible(k, top, this.hurry && this.band === null);
    this.news.legible(k);
  }

  /** The challenge's modifiers, a chip each down the right under the stage (hudMods.ts); the
   *  hint line makes way for them. */
  showMods(ids: readonly ModifierId[], trial: HeroKind | null): void {
    this.mods.show(ids, trial);
  }

  /** "Wave n/10", or just "Wave n" in endless mode, which has no last wave. */
  private waveLabel(n: number): string {
    return this.battle?.setup.endless ? t('waveEndless', { n }) : t('wave', { n, total: waveCount(this.battle?.setup.stage ?? 1) });
  }

  react(events: BattleEvent[]): void {
    // the merge hint has done its job once the player merges
    if (events.some((ev) => ev.type === 'merge')) this.hint = false;
    this.news.react(events, this.battle, this.firstBoss, (n) => this.waveLabel(n));
  }

  /** A line where the new enemy's goes, for `seconds`; '' takes it away. */
  note(text: string, seconds: number): void {
    this.news.note(text, seconds);
  }

  get noted(): string {
    return this.news.noted;
  }

  /** A coin flying off a kill (BattleView's kills) reached the counter: the coin bumps. */
  coinLanded(): void {
    this.coinPop = 1;
  }

  /** The coin at the board's size, bumped by `coinPop`, its centre staying at coinAt(). */
  private sizeCoin(): void {
    const k = Math.min(this.boost, 1.25) * (1 + 0.3 * this.coinPop);
    const at = this.coinAt();
    this.coin.scale.set(k);
    this.coin.position.set(at.x - 90 * k, at.y - 60 * k);
  }

  update(dt: number): void {
    const b = this.battle;
    if (!b) return;
    if (this.coinPop > 0) {
      this.coinPop = Math.max(0, this.coinPop - dt * 6);
      this.sizeCoin();
    }
    const wave = this.waveLabel(b.wave);
    // a goal battle may put its own line there (armyView.ts)
    const own = ARMY_VIEW.on?.wave(b, this.waveText, (s, n) => this.note(s, n));
    if (!own && wave !== this.waveText.text) {
      if (this.waveText.text !== '') this.waveBump.kick();
      this.waveText.text = wave;
    }
    if (this.waveBump.moving) this.waveText.scale.set(Math.min(this.boost, 1.25) * this.waveBump.step(dt));
    const gold = `${b.gold}`;
    if (gold !== this.goldText.text) {
      if (this.goldText.text !== '') this.goldBump.kick();
      this.goldText.text = gold;
      this.fitGold();
    }
    if (this.goldBump.moving) this.fitGold(this.goldBump.step(dt));
    // nothing to pause once the battle is over
    this.pauseButton.visible = !b.result;
    this.speedButton.visible = this.hurry && !b.result;
    this.speedButton.show(this.speed);
    // a full grid says so on the button, and what to do about it, rather than just going grey
    const full = !b.paused && !b.result && b.freeSlots().length === 0;
    const pair = full ? mergeablePair(b) : null;
    this.summonButton.set(summonLook(b, pair !== null));
    const top = Math.min(this.boost, 1.25);
    if (this.spots) flowWords(this.goldText, this.waveText, this.stageText, this.spots.upgrade - (BUTTON.w * BAND_BUTTON) / 2 - BAND_GAP, top, this.goldBump.at, this.waveBump.at);
    else clearWords(this.goldText, this.waveText, this.stageText, top, this.goldBump.at, this.waveBump.at);
    this.mods.update(b, (p) => (this.band === null || !this.field ? p : this.toLocal(this.field.toGlobal(p))), dt);
    this.plates.fit([{ text: this.waveText, bump: this.waveBump.at }, { text: this.stageText }, { text: this.goldText, bump: this.goldBump.at, coin: { ...this.coinAt(), r: 26 * Math.min(this.boost, 1.25) } }]);
    this.shake = Math.max(0, this.shake - dt);
    this.summonButton.x = this.summonX + Math.sin(this.shake * 60) * 14 * (this.shake / 0.35);
    // the board's hand: at a pair on a full grid, else at the next move (boardNudge.ts)
    const shown = this.guide.update(b, full, pair, dt);
    this.pulseTime = this.pulse || shown === 'summon' ? this.pulseTime + dt : 0;
    this.summonButton.update(dt, this.buttonScale * (1 + 0.08 * Math.sin(this.pulseTime * Math.PI * 1.5) ** 2));
    this.upgradeButton.update(dt, this.buttonScale);
    this.upgradeButton.set(upgradeLook(b));
    // a gift on its way fills the locked button's face; the gold coming in, a bar under it
    const fill = buttonFill(b, 'summon', this.guide.early);
    const locked = b.giftLeft() > 0 && b.freeSlots().length > 0;
    this.summonButton.wait(locked ? fill : null);
    drawFill(this.summonFill, locked ? null : fill, BUTTON.w, BUTTON.h);
    drawFill(this.upgradeFill, buttonFill(b, 'upgrade', this.guide.early), BUTTON.w, BUTTON.h);
    // the opening hint, or a word on what to do while the board points at a pair
    this.hintBox.update(b.seconds, this.hint, this.guide.pointing, full, this.veteran, this.mods.children.length > 0);
    this.news.update(dt, b);
    // one word at a time: the opening hint fades while a wave's banner covers its place (the full
    // grid's word stays, the player is stuck without it)
    if (!this.guide.pointing) this.hintBox.alpha *= 1 - this.news.cover;
  }

  /** A tap on the grey summon button: it shakes, and on a full grid the board points at a pair. */
  private blocked(): void {
    this.shake = 0.35;
    if (this.battle) this.guide.ask(this.battle);
  }

  /** The field when it is turned on its side, to find its cells. */
  private turned(): Container | null {
    return this.band === null ? null : this.field;
  }

  /** Where a button is on the board, for the tutorial to point at. */
  buttonRect(which: 'summon' | 'upgrade'): { x: number; y: number; w: number; h: number } {
    const b = which === 'summon' ? this.summonButton : this.upgradeButton;
    const w = BUTTON.w * b.scale.x;
    const h = BUTTON.h * b.scale.y;
    const x = which === 'summon' ? this.summonX : b.x;
    return { x: this.x + x - w / 2, y: b.y - h / 2, w, h };
  }

  /** A line in the wave banner's place, e.g. the tutorial saying it did a step. */
  say(text: string): void {
    this.news.show(text);
  }
}
