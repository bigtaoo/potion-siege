// The battle's heads-up display: wave, gold and the pause button at the top, the upgrade and summon buttons on
// either side of the commander at the bottom.

import { Container, Graphics, Sprite } from 'pixi.js';
import { t, type TextKey } from '../i18n';
import { slotCenter, type Battle } from '../sim/battle';
import type { ModifierId } from '../sim/challenge';
import { resists } from '../sim/enemies';
import { mergeablePair } from '../sim/tutorial';
import { BALANCE, BOSS_KINDS, ENEMY_KINDS, isBoss, type BattleEvent, type BossKind, type HeroKind } from '../sim/types';
import { FIRST_STAGE, FIRST_WAVE, bossForStage, endlessBoss, endlessChapter, waveCount } from '../sim/waves';
import { isHordeWave } from '../sim/horde';
import { handTexture } from './art';
import { handOff } from './battleView/cmdHints';
import { COIN_TARGET } from './battleView/killFx';
import { bossTag, enemySprite, fit, ink, LIGHT, lightTile, medal, P, tappable } from './kit';
import { drawArc, pointingHand, quad } from './Tutorial';
import { BossPreview } from './bossPreview';
import { buttonFill, drawFill } from './buttonFill';
import { BAND_GAP, BAND_RIGHT, bandSpots, flowWords, type BandSpots } from './hudLand';
import { MOD_CHIP, ModChips } from './hudMods';
import { HudPlates } from './hudPlates';
import { NextMove } from './nextMove';
import { SpeedButton } from './speedButton';
import { summonPrice } from './summonPrice';
import { Button, COLORS, label } from './ui';
import { DESIGN_H, DESIGN_W } from './viewport';
import { BAND_BUTTON } from './wideLayout';

const HINT_SECONDS = 25;
/** The wave banner's height; a boss wave's goes down the field, out of the way of the boss
 *  coming in at the top, with the boss card under it. */
const BANNER_Y = 270;
const BOSS_BANNER_Y = 620;
const BOSS_CARD_Y = 850;
const BUTTON = { w: 320, h: 150, y: DESIGN_H - 120 };
/** How long the grid stays full with a pair to fuse and gold for a summon before the board
 *  points at the pair by itself. */
const NUDGE_AFTER = 2;
/** The same for a veteran, who may well be about to fuse: the board points later, at once only when
 *  a summon is tapped on a full grid. */
const VETERAN_NUDGE_AFTER = 5;
/** Merges after which a player knows how: the board points later (VETERAN_NUDGE_AFTER), with no
 *  plate explaining. */
export const VETERAN_MERGES = 20;

export class Hud extends Container {
  private readonly plates = new HudPlates();
  private readonly coin = new Graphics();
  private readonly waveText = label('', 56);
  private readonly stageText = label('', 44, { fill: COLORS.gold });
  private readonly goldText = label('', 56, { fill: COLORS.gold });
  /** The opening hint as a banner: cream words on a dark plate with a brass rim, under the wave line. */
  private readonly hintText = label(t('hint'), 46, { fill: 0xfff3d6, wordWrap: true, wordWrapWidth: 860, breakWords: true, align: 'center', lineHeight: 60 });
  private readonly hintPlate = new Graphics();
  private readonly hintBox = new Container();
  private hintSize = '';
  private readonly banner = label('', 76, { fill: COLORS.gold });
  /** Under the wave banner, on the wave a kind first comes in: its name and what it fears. */
  private readonly newcomer = label('', 44, { wordWrap: true, wordWrapWidth: 960, breakWords: true, align: 'center' });
  /** In a daily challenge, its modifiers as chips under the stage. */
  private readonly mods = new ModChips();
  private readonly summonButton: Button;
  private readonly upgradeButton: Button;
  /** Under each, the bar of what a grey button waits for (buttonFill.ts). */
  private readonly summonFill = new Graphics();
  private readonly upgradeFill = new Graphics();
  /** Top right, the stage line to its left: opens the pause panel. */
  private readonly pauseButton: Container;
  /** Under the pause button, on a stage won before: the battle at 1.5x (game/battleSpeed.ts). */
  private readonly speedButton: SpeedButton;
  /** The speed button shows in this battle (offerSpeed); `fast`: the player turned it on. */
  private hurry = false;
  fast = false;
  private bannerTime = 0;
  /** The banner's size before its pop: small enough that a long line stays on the board at the pop's peak. */
  private bannerFit = 1;
  /** The small words' growth on a small board (see textBoost). */
  private boost = 1;
  /** 1 as a coin of a kill lands on the counter, settling back to 0 (coinLanded). */
  private coinPop = 0;
  private newcomerTime = 0;
  /** A new chapter boss's card: its art, name, what it does and what it is weak to. */
  private readonly bossCard = new Container();
  private readonly preview = new BossPreview(BOSS_CARD_Y);
  private battle: Battle | null = null;
  /** Off while the tutorial does the explaining. */
  hint = true;
  /** The full-grid pointer on the board; off while the tutorial points at things itself. */
  nudge = true;
  /** Past VETERAN_MERGES: the pointer later and no plate. */
  veteran = false;
  /** The settings' hints switch: the hand at the next move when idle, past the early battles. */
  hints = true;
  /** Stage 1's boss gets the new-enemy card too, once (game/battleTips.ts). */
  firstBoss = false;
  /** Around the two cells that could fuse while the grid is full: pulsing rings, the dragging
   *  arc and the tutorial's hand. Takes no taps, so the drag reaches the board under it. */
  private readonly nudgeRings = new Graphics();
  private readonly nudgeArc = new Graphics();
  private readonly nudgeHand = new Container();
  /** Seconds the grid has been full with a pair and gold for a summon; the pointer shows past NUDGE_AFTER. */
  private fullTime = 0;
  /** The player tapped the grey summon button on a full grid: point at once until a cell frees up. */
  private asked = false;
  private nudgeTime = 0;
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
  /** The hand at the next move when the grid is not full (nextMove.ts); its `onHint` reports the
   *  idle hand. */
  readonly next = new NextMove();
  /** One of the player's first battles: the hand shows each move as soon as it can be made. */
  private early = false;

  constructor(onSummon: () => void, onUpgrade: () => void, onPause: () => void) {
    super();
    this.speedButton = new SpeedButton(() => (this.fast = !this.fast));
    this.speedButton.position.set(DESIGN_W - 62, 172);
    this.pauseButton = tappable(new Container(), onPause);
    this.pauseButton.label = 'pause';
    this.pauseButton.position.set(DESIGN_W - 62, 62);
    this.pauseButton.addChild(medal(44), new Graphics().roundRect(-15, -17, 11, 34, 3).roundRect(4, -17, 11, 34, 3).fill(P.cream).stroke({ width: 4, color: P.line }));
    this.upgradeButton = new Button('', BUTTON.w, BUTTON.h, 0x7a4fd0, onUpgrade, 46);
    this.upgradeButton.position.set(190, BUTTON.y);
    this.summonButton = new Button('', BUTTON.w, BUTTON.h, COLORS.button, onSummon, 46, () => this.blocked());
    this.summonButton.position.set(DESIGN_W - 190, BUTTON.y);
    this.summonButton.addChild(this.summonFill);
    this.upgradeButton.addChild(this.upgradeFill);
    this.waveText.position.set(DESIGN_W / 2, 60);
    this.stageText.anchor.set(1, 0.5);
    this.stageText.position.set(DESIGN_W - 125, 60);
    this.coin.circle(90, 60, 26).fill(COLORS.gold).stroke({ width: 5, color: 0x0a1320 });
    this.goldText.anchor.set(0, 0.5);
    this.goldText.position.set(130, 60);
    // hung from its top, under the wave line, so a bigger hint grows down the field
    this.hintText.anchor.set(0.5, 0);
    this.hintBox.position.set(DESIGN_W / 2, 118);
    this.hintBox.addChild(this.hintPlate, this.hintText);
    // high on the field, above where the enemies walk in, so it does not hide them
    this.banner.position.set(DESIGN_W / 2, BANNER_Y);
    this.banner.alpha = 0;
    this.newcomer.position.set(DESIGN_W / 2, 370);
    this.newcomer.alpha = 0;
    for (const o of [this.nudgeRings, this.nudgeArc, this.nudgeHand]) o.eventMode = 'none';
    this.nudgeHand.addChild(pointingHand());
    this.nudgeHand.rotation = Math.PI - 0.35;
    this.addChild(this.plates, this.coin, this.waveText, this.stageText, this.goldText, this.hintBox, this.banner, this.newcomer, this.bossCard, this.preview, this.mods);
    this.addChild(this.nudgeRings, this.nudgeArc, this.upgradeButton, this.summonButton, this.pauseButton, this.speedButton, this.nudgeHand);
  }

  /** Lays the HUD out for the screen: `band` is the design y of the band under a field turned on
   *  its side (wideLayout.ts), where the gold and the buttons go, or null on the upright board. */
  place(band: number | null): void {
    if (band === this.band) return;
    this.band = band;
    const y = band ?? BUTTON.y;
    this.upgradeButton.position.set(190, y);
    this.summonButton.position.set((this.summonX = DESIGN_W - 190), y);
    this.upgradeButton.scale.set(band === null ? 1 : BAND_BUTTON);
    // the challenge's chips: under the stage upright, else in the board's free top right corner
    this.mods.place((band === null ? DESIGN_W : BAND_RIGHT) - MOD_CHIP.right, band === null ? MOD_CHIP.top : MOD_CHIP.landTop);
    // on the band the words run on from the left; upright the wave is centred, the stage right
    this.waveText.anchor.set(band === null ? 0.5 : 0, 0.5);
    this.stageText.anchor.set(band === null ? 1 : 0, 0.5);
    this.legible(this.boost, true);
  }

  /** Where the coin's centre is: top left of the board, or left of the buttons in the band. */
  private coinAt(): { x: number; y: number } {
    return this.spots?.coin ?? { x: 90, y: 60 * Math.min(this.boost, 1.25) };
  }

  /** The gold at the top line's size; in the band a long sum narrows to stop short of the upgrade button. */
  private fitGold(): void {
    const top = Math.min(this.boost, 1.25);
    this.goldText.scale.set(top);
    if (this.band === null) return;
    const room = 300 * top;
    if (this.goldText.width > room) this.goldText.scale.set((top * room) / this.goldText.width);
  }

  /** A new battle: at 1x, with the speed button if `hurry` (game/battleSpeed.ts canHurry);
   *  `early`, one of the player's first (nudges.ts topPick). */
  offerSpeed(hurry: boolean, early = false): void {
    this.early = early;
    this.hurry = hurry;
    this.fast = false;
    // the merge hint's plate would run under the button; a stage won before has taught merging anyway
    if (hurry) this.hint = false;
  }

  attach(battle: Battle): void {
    this.battle = battle;
    this.next.reset(battle);
    this.bannerTime = 0;
    this.banner.alpha = 0;
    this.newcomerTime = 0;
    this.newcomer.alpha = 0;
    this.bossCard.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.preview.reset();
    this.stageText.text = battle.setup.endless ? t('endless.title') : t('stage', { n: battle.setup.stage });
    this.mods.show([], null);
    this.fullTime = 0;
    this.asked = false;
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
    this.hintBox.scale.set(Math.min(k, 1.3));
    this.hintBox.y = 118 + (top - 1) * 40;
    this.hintText.style.wordWrapWidth = 940 / Math.min(k, 1.3) - 80;
    this.newcomer.scale.set(Math.min(k, 1.3));
    this.newcomer.style.wordWrapWidth = 960 / Math.min(k, 1.3);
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
    this.preview.react(events, this.battle);
    for (const ev of events) {
      // the merge hint has done its job once the player merges
      if (ev.type === 'merge') this.hint = false;
      if (ev.type !== 'wave') continue;
      this.show(ev.boss ? t('bossWave') : isHordeWave(ev.wave) ? t('hordeWave') : this.waveLabel(ev.wave), ev.boss ? BOSS_BANNER_Y : BANNER_Y);
      const stage = this.battle?.setup.stage;
      // endless mode brings in every other chapter's boss in turn: each gets its card on its first lap
      const visitor = this.battle?.setup.endless && ev.boss ? endlessBoss(ev.wave) : undefined;
      const firstLap = ev.wave - BALANCE.waves.count <= (BOSS_KINDS.length - 1) * BALANCE.endless.bossEvery;
      const kind =
        visitor && visitor !== bossForStage(BALANCE.endless.stage)
          ? firstLap ? visitor : undefined
          : (ENEMY_KINDS.find((k) => FIRST_STAGE[k] > 1 && FIRST_STAGE[k] === stage && FIRST_WAVE[k] === ev.wave) ?? (this.firstBoss && ev.boss && stage ? bossForStage(stage) : undefined));
      if (kind) {
        const weak = resists(kind).filter((r) => r.value > 1).map((r) => t(`hero.${r.element}`));
        if (isBoss(kind)) {
          this.newcomer.text = '';
          this.showBoss(kind, weak.join(t('listSep')));
        } else this.newcomer.text = t('newEnemy', { name: t(`enemy.${kind}`), weak: weak.join(t('listSep')) });
        this.newcomerTime = 5;
      } else if (this.battle?.setup.endless && ev.wave > 1 && endlessChapter(ev.wave) !== endlessChapter(ev.wave - 1)) {
        // endless mode moves on to the next chapter's field: say where
        this.newcomer.text = t('endlessChapter', { name: t(`chapter.name.${BALANCE.chapters[endlessChapter(ev.wave) - 1].id}` as TextKey) });
        this.newcomerTime = 5;
      }
    }
  }

  /** A line where the new enemy's goes, for `seconds`; '' takes it away. */
  note(text: string, seconds: number): void {
    this.newcomer.text = text;
    this.newcomerTime = text ? seconds : 0;
  }

  get noted(): string {
    return this.newcomerTime > 0 ? this.newcomer.text : '';
  }

  private showBoss(kind: BossKind, weak: string): void {
    const c = this.bossCard;
    c.removeChildren().forEach((o) => o.destroy({ children: true }));
    const w = 900;
    const tx = -w / 2 + 250;
    const room = w / 2 - 30 - tx;
    const head = fit(ink(t('bossNew'), 34, { fill: LIGHT.edge }), room);
    const name = fit(ink(t(`enemy.${kind}`), 52), room);
    const lines = [head, name];
    if (kind !== 'boss') lines.push(fit(ink(t(`codex.trait.${kind}`), 34), room));
    lines.push(fit(ink(t('bossWeak', { weak }), 34, { fill: P.redInk }), room));
    const h = 64 + (lines.length - 1) * 62;
    const art = enemySprite(kind, 200, Math.min(220, h - 30));
    art.position.set(-w / 2 + 130, 0);
    const tag = bossTag(22);
    tag.position.set(-w / 2 + 130, h / 2 - 26);
    c.addChild(lightTile(w, h, 28), art, tag);
    lines.forEach((l, i) => {
      l.anchor.set(0, 0.5);
      l.position.set(tx, -h / 2 + 36 + i * 62);
      c.addChild(l);
    });
    // under the BOSS WAVE banner
    c.position.set(DESIGN_W / 2, BOSS_CARD_Y);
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
    this.waveText.text = this.waveLabel(b.wave);
    const gold = `${b.gold}`;
    if (gold !== this.goldText.text) {
      this.goldText.text = gold;
      this.fitGold();
    }
    // nothing to pause once the battle is over
    this.pauseButton.visible = !b.result;
    this.speedButton.visible = this.hurry && !b.result;
    this.speedButton.show(this.fast);
    // a full grid says so on the button, and what to do about it, rather than just going grey
    const full = !b.paused && !b.result && b.freeSlots().length === 0;
    const pair = full ? mergeablePair(b) : null;
    this.summonButton.text.text = full ? t(pair ? 'full.merge' : 'full.upgrade') : `${t('summon')}${summonPrice(b)}`;
    this.summonButton.setEnabled(b.canSummon());
    if (this.spots) flowWords(this.goldText, this.waveText, this.stageText, this.spots.upgrade - (BUTTON.w * BAND_BUTTON) / 2 - BAND_GAP, Math.min(this.boost, 1.25));
    this.mods.update(b, (p) => (this.band === null || !this.field ? p : this.toLocal(this.field.toGlobal(p))), dt);
    this.plates.fit([{ text: this.waveText }, { text: this.stageText }, { text: this.goldText, coin: { ...this.coinAt(), r: 26 * Math.min(this.boost, 1.25) } }]);
    this.shake = Math.max(0, this.shake - dt);
    this.summonButton.x = this.summonX + Math.sin(this.shake * 60) * 14 * (this.shake / 0.35);
    // the next move: at once in the first battles, else for a player who has stopped
    const shown = this.next.update(b, this.early, this.nudge && (this.early || this.hints), dt);
    this.pulseTime = this.pulse || shown === 'summon' ? this.pulseTime + dt : 0;
    this.summonButton.scale.set(this.upgradeButton.scale.x * (1 + 0.08 * Math.sin(this.pulseTime * Math.PI * 1.5) ** 2));
    if (!full) this.asked = false;
    this.fullTime = pair && b.gold >= b.summonCost() ? this.fullTime + dt : 0;
    const nudgePair = this.nudge && pair && (this.asked || this.fullTime >= (this.veteran ? VETERAN_NUDGE_AFTER : NUDGE_AFTER)) ? pair : null;
    this.pointAt(nudgePair ?? shown, dt);
    this.upgradeButton.text.text = `${t('upgrade')}\n● ${b.upgradeCost()}`;
    this.upgradeButton.setEnabled(b.canUpgrade());
    drawFill(this.summonFill, buttonFill(b, 'summon', this.early), BUTTON.w, BUTTON.h);
    drawFill(this.upgradeFill, buttonFill(b, 'upgrade', this.early), BUTTON.w, BUTTON.h);
    for (const btn of [this.summonButton, this.upgradeButton]) {
      // as big as the boost asks while the caption still fits on the button
      const raw = btn.text.scale.x;
      const w = btn.text.width / raw;
      const h = btn.text.height / raw;
      btn.text.scale.set(Math.min(this.boost, (BUTTON.w - 36) / w, (BUTTON.h - 12) / h));
    }
    // the opening hint, or a word on what to do while the board points at a pair
    const pointing = this.nudgeArc.visible;
    const opening = this.hint && b.seconds < HINT_SECONDS;
    this.hintBox.visible = ((pointing && !this.veteran) || opening) && this.mods.children.length === 0;
    const words = pointing && full ? t('full.hint') : t('hint');
    if (this.hintText.text !== words) this.hintText.text = words;
    if (this.hintBox.visible) this.fitHint();
    // the opening one fades out over its last second
    this.hintBox.alpha = pointing ? 1 : Math.min(1, HINT_SECONDS - b.seconds);

    this.bannerTime = b.paused ? 0 : Math.max(0, this.bannerTime - dt);
    this.banner.alpha = Math.min(1, this.bannerTime);
    this.banner.scale.set(this.bannerFit * (1 + Math.max(0, this.bannerTime - 1.7) * 0.6));
    this.newcomerTime = b.paused ? this.newcomerTime : Math.max(0, this.newcomerTime - dt);
    this.newcomer.alpha = Math.min(1, this.newcomerTime);
    this.bossCard.alpha = this.newcomer.alpha;
    this.bossCard.scale.set(1 + Math.max(0, this.newcomerTime - 4.8) * 0.8);
    this.preview.update(dt, b);
  }

  /** A tap on the grey summon button: it shakes, and on a full grid the board points at a pair. */
  private blocked(): void {
    this.shake = 0.35;
    const b = this.battle;
    if (b && !b.paused && b.freeSlots().length === 0) this.asked = true;
  }

  /** The pointer over the two cells of `pair` (design units), or hidden when it is null: the
   *  tutorial's merge look, its hand dragging along an arc from one to the other. A button has
   *  the hand alone tapping it, as the tutorial does. */
  private pointAt(pair: [number, number] | 'summon' | 'upgrade' | null, dt: number): void {
    this.nudgeRings.visible = this.nudgeArc.visible = handOff.board = Array.isArray(pair);
    this.nudgeHand.visible = pair !== null;
    if (!pair) {
      this.nudgeTime = 0;
      return;
    }
    // the painted glove once it has loaded
    if (handTexture() && !(this.nudgeHand.children[0] instanceof Sprite)) {
      this.nudgeHand.removeChildren().forEach((c) => c.destroy());
      this.nudgeHand.addChild(pointingHand());
    }
    const s = (this.nudgeTime += dt);
    if (!Array.isArray(pair)) {
      // taps along the finger: back up toward the wrist, then down onto the button
      const bob = Math.abs(Math.sin(s * 4)) * 26;
      const button = pair === 'summon' ? this.summonButton : this.upgradeButton;
      this.nudgeHand.position.set(button.x - Math.sin(0.35) * bob, button.y - Math.cos(0.35) * bob);
      this.nudgeHand.alpha = 1;
      this.nudgeHand.scale.set(1);
      return;
    }
    // the cells where they lie: on a field turned on its side, turned with it
    const field = this.band === null ? null : this.field;
    const cellW = field ? BALANCE.grid.cellH : BALANCE.grid.cellW;
    const cellH = field ? BALANCE.grid.cellW : BALANCE.grid.cellH;
    const [from, to] = pair.map((slot) => (field ? this.toLocal(field.toGlobal(slotCenter(slot))) : slotCenter(slot)));
    const pulse = 0.5 + 0.5 * Math.sin(s * 5);
    const r = this.nudgeRings.clear();
    for (const c of [from, to]) {
      const x = c.x - cellW / 2 - 10;
      const y = c.y - cellH / 2 - 10;
      r.roundRect(x, y, cellW + 20, cellH + 20, 30).stroke({ width: 10, color: P.brassLight, alpha: 0.35 + 0.55 * pulse });
      r.roundRect(x, y, cellW + 20, cellH + 20, 30).stroke({ width: 3, color: LIGHT.edge, alpha: 0.6 });
    }
    const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 60 - 0.25 * Math.hypot(to.x - from.x, to.y - from.y) };
    drawArc(this.nudgeArc.clear(), from, mid, to);
    // drags along the arc, then lifts and starts again
    const cycle = (s % 1.8) / 1.8;
    const k = Math.min(1, Math.max(0, (cycle - 0.15) / 0.65));
    const p = quad(from, mid, to, k * k * (3 - 2 * k));
    this.nudgeHand.position.set(p.x, p.y);
    this.nudgeHand.alpha = cycle > 0.9 ? 1 - (cycle - 0.9) * 10 : Math.min(1, cycle * 10);
    this.nudgeHand.scale.set(cycle < 0.15 ? 1.08 - cycle * 0.5 : 1);
  }

  /** The hint's plate around its words, drawn again when they wrap differently. */
  private fitHint(): void {
    const w = this.hintText.width + 64;
    const h = this.hintText.height + 30;
    const size = `${Math.round(w)}x${Math.round(h)}`;
    if (size === this.hintSize) return;
    this.hintSize = size;
    this.hintText.y = 15;
    this.hintPlate.clear().roundRect(-w / 2, 0, w, h, 28).fill({ color: 0x14202c, alpha: 0.82 }).stroke({ width: 5, color: P.brass });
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
    this.show(text);
  }

  private show(text: string, y = BANNER_Y): void {
    this.banner.text = text;
    this.banner.y = y;
    this.banner.scale.set(1);
    this.bannerFit = Math.min(1, (DESIGN_W - 40) / (this.banner.width * 1.18));
    this.bannerTime = 2;
  }
}
