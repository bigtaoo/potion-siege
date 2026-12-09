// Draws a battle (field, wall, enemies, shots, effects, the heroes on the wall) and turns drags
// between cells into moves and merges. The layers and effects are drawn in battleView/; this
// stacks them, turns the battle's events into effects and handles the touches.

import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { t as tr } from '../i18n';
import { SLOT_COUNT, slotCenter, type Battle } from '../sim/battle';
import { mergeablePair } from '../sim/tutorial';
import { FP, TICK_RATE } from '../sim/math/fixed';
import { BALANCE, type BattleEvent, type EnemyKind } from '../sim/types';
import { SpriteLayer, loadField, potionLook } from './art';
import { HIT_TIME, beamLine, chainBolt, glassShards, gustWave, hitEffect, pushLines, rewindWave, vortexSwirl } from './effects';
import { PotionLayer, throwingHand } from './potion';
import { DUST_TIME, RushWatch, hordeDust } from './hordeFx';
import { COLORS } from './ui';
import { DESIGN_W } from './viewport';
import { CommanderArt, badgeAt, commanderMid, onCommander } from './battleView/commander';
import { CastAim } from './battleView/castAim';
import { SPELL_COLOR, SPELL_WORD } from './battleView/spellLook';
import { EnemyLayer } from './battleView/enemies';
import { acidPool, acidSplash, flaskBurst, frostBurst, landingMark } from './battleView/castFx';
import { FieldArt, fieldOf } from './battleView/field';
import { FIGURE_HEIGHT, drawCell } from './battleView/figures';
import { starGrow } from './starForm';
import { FLIGHT, HeroCells } from './battleView/heroCells';
import { BLOWS_PER_FRAME, HEAVY, wallBlow } from './battleView/wallBlows';
import { Floaters } from './battleView/floaters';
import { KillFx } from './battleView/killFx';
import { ReactionFx } from './battleView/reactionFx';
import { FxLayer } from './battleView/fxLayer';
import { layerGroup } from './battleView/layerGroups';
import { HITSTOP, Impact, SHAKE_MAX } from './battleView/impact';
import { hitFx } from './battleView/fxBits';
import { killBurst, shotLanded } from './battleView/impactKill';
import { SCAR_OF, Scars } from './battleView/impactScars';
import { Finale } from './battleView/impactFinale';
import type { BossShown } from './battleView/bannerStage';
import { MergeAnims } from './battleView/merges';
import { ShotLayer } from './battleView/shots';
import { WallTube } from './battleView/wallTube';
import { BAR_H, BAR_Y, WALL_TOP, drawWallTop } from './battleView/wall';
import { reducedMotion } from './media';
import { WallLoss } from './wallLoss';
import { aside, isLand, keepUpright } from './landView';
import { ARMY_VIEW } from './armyView';

const F = BALANCE.field;
const G = BALANCE.grid;
/** Seconds without touching the grid before a mergeable pair starts hopping. */
const HINT_AFTER = 5;
/** The room between a turned field's wall bar and its numbers beside it. */
const LAND_NUMBERS_GAP = 18;

export class BattleView extends Container {
  private readonly field = new FieldArt();
  private readonly grid = new Graphics();
  private readonly under = new Graphics();
  /** The wall's top, under the enemies so they stand behind its merlons' shadows. */
  private readonly wall = new Graphics();
  /** The open cells the wall was drawn for, one bit each. */
  private wallKey = -1;
  private readonly enemies = new EnemyLayer();
  private readonly world = new Graphics();
  /** The wall's health tube, over what `world` draws. */
  private readonly tube = new WallTube();
  private readonly heroArt = new SpriteLayer();
  private readonly potions = new PotionLayer();
  private readonly shots = new ShotLayer();
  private readonly heroOver = new Graphics();
  /** The commander's art and marks, apart from the potions' so a win's cheer hops only the potions. */
  private readonly cmdArt = new SpriteLayer();
  private readonly cmdOver = new Graphics();
  private readonly dragArt = new SpriteLayer();
  private readonly dragPotions = new PotionLayer();
  private readonly fx = new FxLayer();
  private readonly merges = new MergeAnims(this.fx);
  private readonly heroes = new HeroCells(this.merges);
  private readonly drag = new Graphics();
  /** The wall's losses popping beside its tube (wallLoss.ts); the tube alone shows what is left. */
  private readonly wallText = new WallLoss();
  private readonly cmd = new CommanderArt();
  private readonly aim = new CastAim();
  private readonly floaters = new Floaters();
  private readonly reactions = new ReactionFx();
  /** The coins flying off each kill and the kill streak; `kills.landed` is the HUD's to set. */
  readonly kills = new KillFx();
  dragFrom: number | null = null; // the held hero's cell: auto-merge waits while one is held
  private dragPos = { x: 0, y: 0 };
  /** The shake, the hitstop and a boss's slow-mo: the view's only (see `warp`). */
  readonly impact = new Impact();
  /** Scorch, frost and acid marks left on the road. */
  private readonly scars = new Scars();
  private readonly finale = new Finale();
  /** Whether the screen shakes at all: the player's setting (view/media.shakeOn). */
  shakes: () => boolean = () => true;
  /** The frame governor's level (view/quality.ts): the scenery's life steps down with it. */
  scenery: () => number = () => 2;
  /** When the rushes of the horde (the first wave) come in, each with a cloud of dust. */
  private rushes = new RushWatch();
  private battle: Battle | null = null;
  private time = 0;
  private idle = 0;
  /** Enemy blows on the wall so far this frame. */
  private blows = 0;
  /** The groups of layers over the wall's (see layerGroups.ts), whose figures keepUpright stands up. */
  private readonly above: Container[];
  /** The layers a win's cheer hops up: the potions and their marks. */
  private readonly hopping: Container[] = [this.heroArt, this.potions, this.heroes.badges, this.heroOver];

  constructor() {
    super();
    // the field and the wall; the enemies and what flies at them; the wall's potions and the
    // commander; the words, the coins and a dragged potion over everything
    const ground = layerGroup('ground', this.field.ground, this.scars, this.wall, this.finale);
    const e = this.enemies;
    const foes = layerGroup('foes', e.marks.shadows, this.under, this.fx.ground, e.dead, e.art, e.flash, this.world, this.tube, e.marks.bars, this.shots.art, this.fx.mid, this.fx.bits.layer);
    const floor = this.cmd.floor;
    const heroes = layerGroup('heroes', this.grid, floor.circle, floor.glow, floor.shadow, this.heroArt, this.cmdArt, this.potions, this.heroes.badges, this.heroOver, this.cmdOver, this.fx.top, this.aim.g);
    const top = layerGroup('overlay', this.cmd.count, this.cmd.castTap, this.cmd.hints, this.wallText, this.kills, this.floaters, this.drag, this.dragArt, this.dragPotions);
    this.addChild(ground, foes, heroes, top);
    this.above = [foes, heroes, top];
    this.field.build(ground, this.wall, () => this.scenery());
    this.enemies.onBlow = (x, y, r, kind) => this.blow(x, y, r, kind);
    this.impact.still = () => !this.shakes();
    this.eventMode = 'static';
    // the view is the only target: its layers only draw, so a touch or a move never walks them
    this.interactiveChildren = false;
    // the grid for the drags, the commander for the casts, everything while a spell is picked up
    const grid = new Rectangle(G.x0, G.y0, G.cellW * G.cols, G.cellH * G.rows);
    this.hitArea = { contains: (x: number, y: number) => this.aim.active || grid.contains(x, y) || onCommander(x, y) };
    this.on('pointerdown', (e) => this.onDown(e));
    this.on('globalpointermove', (e) => this.onMove(e));
    this.on('pointerup', (e) => this.onUp(e));
    this.on('pointerupoutside', (e) => this.onUp(e));
  }

  /** Whether the wall's tube shows where three stars end: on a stage battle not revived (app.ts). */
  starMark: () => boolean = () => false;

  attach(battle: Battle): void {
    this.battle = battle;
    this.field.reset();
    this.field.show(fieldOf(battle));
    this.fx.clear();
    this.dragFrom = null;
    this.wallText.reset();
    this.cmd.reset();
    this.aim.reset();
    this.heroes.clear();
    this.shots.clear();
    this.merges.clear();
    this.floaters.hideAll();
    this.kills.clear();
    this.reactions.clear();
    this.impact.clear();
    this.scars.clear();
    this.finale.clear();
  }

  /** The boss whose bar hangs at the top of the screen (bannerStage.ts), drawn this frame. */
  get boss(): BossShown {
    return { boss: this.enemies.marks.boss, trail: this.enemies.marks.bossTrail };
  }

  /** The battle's pace the view asks for this frame: held in a hitstop, slowed after a boss. */
  get warp(): number {
    return this.impact.warp;
  }

  /** Lets the field and the floor reach past the board's ends into the screen's spare room. */
  reach(top: number, bottom: number): void {
    this.field.reach(top, bottom);
  }

  /** Grows the wall's numbers and the commander's count for a small board. */
  legible(k: number): void {
    // on a turned field they stand in the strip behind the bar, no wider than it
    this.wallText.legible(Math.min(k, isLand() ? 1.1 : 1.4));
    this.cmd.legible(k);
  }

  /** Turns battle events into short-lived effects. */
  /** Another hand is up, the HUD's at a pair or a tutorial step's: the commander's waits. */
  handHeld(held: boolean): void {
    this.cmd.hints.held = held;
  }

  react(events: BattleEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'wave':
          if (this.battle?.setup.endless) {
            if (fieldOf(this.battle, ev.wave) !== this.field.key) this.field.show(fieldOf(this.battle, ev.wave), true);
            // the next band's field, so it is in by the time the battle gets there
            void loadField(fieldOf(this.battle, ev.wave + BALANCE.endless.chapterEvery));
          }
          break;
        case 'hit':
          this.enemies.tracks.strike(ev.x, ev.y, ev.radius);
          if (SCAR_OF[ev.kind]) this.scars.add(SCAR_OF[ev.kind]!, ev.x, ev.y, Math.min(110, Math.max(36, ev.radius * 0.8)));
          hitFx(this.fx, ev.kind, ev.x, ev.y, ev.radius);
          break;
        case 'beam': {
          const { x1, y1, x2, y2 } = ev;
          this.enemies.tracks.strike(x1, y1, 24);
          this.fx.effect(0.25, (g, life) => beamLine(g, x1, y1, x2, y2, life));
          this.fx.effect(HIT_TIME.light, (g, life) => hitEffect(g, 'light', x1, y1, 30, 1 - life));
          break;
        }
        case 'chain': {
          const pts = ev.points;
          for (const p of pts) this.enemies.tracks.strike(p.x, p.y, 20);
          this.fx.effect(0.22, (g, life) => chainBolt(g, pts, life));
          break;
        }
        case 'shot': {
          const b = this.battle;
          const p = b?.projectiles.find((o) => o.id === ev.projectile);
          const c = slotCenter(ev.slot);
          // the battle time at the start of the tick it threw in, where the frame after begins
          const a = b && this.heroes.shot(ev.slot, (b.time - 1) / TICK_RATE, p ? p.tx / FP : c.x, p ? p.ty / FP : 0);
          if (a) {
            const h = b.slots[ev.slot];
            const look = h && potionLook(h.kind);
            if (h && look && h.star < BALANCE.maxStar) {
              // where the hand of the potion that threw is
              const hand = throwingHand(look, FIGURE_HEIGHT * starGrow(h.star) * 1.05);
              this.shots.launch(ev.projectile, hand.x, 40 + hand.y, this.time);
            }
          }
          break;
        }
        case 'kill':
          this.enemies.tracks.died(ev.x, ev.y);
          killBurst(this.fx, ev.x, ev.y, ev.boss ? 'boss' : this.battle && this.enemies.marks.diedElite(ev.kind, ev.x, ev.y, this.battle.enemies) ? 'elite' : 'plain');
          if (ev.boss) {
            if (ev.gold > 0) this.floaters.show(`+${ev.gold}`, ev.x, ev.y, COLORS.gold);
            this.impact.shake(SHAKE_MAX);
            this.impact.hitstop(HITSTOP.boss);
            this.impact.slowmo();
          } else this.kills.kill(ev.x, ev.y, ev.gold);
          break;
        case 'summon': {
          const c = slotCenter(ev.slot);
          // the commander nods its flask at each summon
          this.cmd.nod = this.time;
          this.heroes.summoned(ev.slot, this.time);
          // it leaves the flask in a flash and lands in its cell in another
          const m = commanderMid();
          this.fx.burst(m.x, m.y, 60, COLORS.gold, 0.25);
          const land = FLIGHT / (FLIGHT + 0.35);
          this.fx.paint(FLIGHT + 0.35, (lv, life) => {
            if (life < 1 - land) lv.disc(c.x, c.y, 80 * (1.2 - life * 0.5), COLORS.gold, (life / (1 - land)) * 0.45);
          });
          break;
        }
        case 'merge':
          // a dropped merge flashes once its potions have swirled together, see MergeAnims.swirls;
          // one the player did not drop (the bot's) flashes at once
          if (!this.merges.fusing(ev.slot)) this.merges.fused(this.battle, ev.slot);
          if (ev.star >= BALANCE.maxStar) this.impact.hitstop(HITSTOP.merge);
          break;
        case 'cast': {
          // the commander draws back and flings the flask at its mark
          const color = SPELL_COLOR[ev.skill];
          this.cmd.cast = { at: this.time, skill: ev.skill };
          const badge = badgeAt();
          this.fx.burst(badge.x, badge.y, 110, color, 0.4);
          this.cmd.thrown.push({ x: ev.x, y: ev.y, at: this.time, flight: ev.flight, skill: ev.skill });
          landingMark(this.fx, ev.x, ev.y, BALANCE.commander[ev.skill].radius, ev.flight, color);
          this.floaters.show(tr(SPELL_WORD[ev.skill]), DESIGN_W / 2, WALL_TOP - 60, color);
          break;
        }
        case 'flask': {
          // the flask comes down: the bomb's fire, the frost's cold, the acid's splash
          this.cmd.thrown.shift();
          if (ev.skill === 'bomb') flaskBurst(this.fx, this.floaters, ev.x, ev.y, ev.radius, ev.hits);
          else if (ev.skill === 'frost') frostBurst(this.fx, ev.x, ev.y, ev.radius, ev.hits);
          else acidSplash(this.fx, ev.x, ev.y, ev.radius);
          this.scars.add(ev.skill === 'bomb' ? 'scorch' : ev.skill, ev.x, ev.y, ev.radius);
          if (ev.skill === 'bomb') {
            this.impact.shake(5);
            this.impact.hitstop(HITSTOP.bomb);
          }
          break;
        }
        case 'cellOpen': {
          this.cmd.pulse = 1;
          const mid = commanderMid();
          this.fx.burst(mid.x, mid.y, 150, COLORS.gold, 0.5);
          const c = slotCenter(ev.slot);
          this.fx.burst(c.x, c.y, 120, 0xffffff, 0.5);
          this.floaters.show(tr('cellOpen'), c.x, c.y, COLORS.gold);
          if (ev.last) this.floaters.show(tr('wallDone'), DESIGN_W / 2, WALL_TOP - 80, COLORS.gold);
          break;
        }
        case 'rewind':
          this.fx.effect(0.7, (g, life) => rewindWave(g, ev.x, ev.y, ev.radius, 1 - life), true);
          break;
        case 'brood':
          // the pendulum door bangs open and the mice tumble out at its feet
          this.fx.burst(ev.x, ev.y + 40, 110, 0xd9a441, 0.4);
          break;
        case 'jar':
          if (ev.up) this.fx.burst(ev.x, ev.y - 120, 170, 0x8fe6f0, 0.5);
          else {
            // the bell jar bursts into glass
            const { x, y } = ev;
            this.fx.effect(0.6, (g, life) => glassShards(g, x, y - 120, 1 - life));
            this.impact.shake(3);
          }
          break;
        case 'leap':
          this.fx.burst(ev.x, ev.y + 60, 90, 0xb8a07a, 0.35);
          break;
        case 'slam': {
          // the anvil comes down on the wall: the potions under it see stars
          this.impact.shake(5);
          this.fx.burst(ev.x, ev.y + 60, 160, 0xff7a2a, 0.4);
          for (const slot of ev.slots) {
            const c = slotCenter(slot);
            this.fx.burst(c.x, c.y, 100, 0xffe25a, 0.35);
          }
          break;
        }
        case 'end':
          this.finale.end(ev.won, this.battle);
          if (!ev.won) this.impact.shake(4);
          break;
        case 'crack': {
          // the rim shatters off the gear king and the crowned core runs on
          const { x, y } = ev;
          killBurst(this.fx, x, y, 'elite');
          this.fx.burst(x, y - 100, 200, 0xb58cff, 0.5);
          this.impact.shake(4);
          break;
        }
        case 'reaction':
          this.reactions.show(this.fx, this.floaters, ev.id, ev.x, ev.y, ev.radius, this.battle?.setup.mastery?.[ev.id]);
          break;
        case 'gust':
          this.fx.effect(0.5, (g, life) => gustWave(g, F.left, F.right, ev.y, ev.depth, 1 - life), true);
          break;
        case 'push': {
          this.enemies.tracks.pushed(ev.id);
          // the lines trail the enemy as it flies back
          const e = this.battle?.enemies.find((o) => o.id === ev.id);
          const r = e ? e.radius / FP : 36;
          this.fx.effect(0.35, (g, life) => pushLines(g, e ? e.x / FP : ev.x, e ? e.y / FP : ev.y, r, 1 - life));
          break;
        }
        default:
          // the offer and the wall hit are the panels', the sound's and the haptics' (src/game,
          // src/audio); the army's own are its view's (armyView.ts)
          ARMY_VIEW.on?.event(this.fx, ev);
          break;
      }
    }
  }

  /** Draws the battle `alpha` of the way through its last tick (see FixedStep). */
  update(dt: number, alpha = 1): void {
    const b = this.battle;
    if (!b) return;
    if (this.rushes.arrived(b)) this.fx.paint(DUST_TIME, hordeDust, true);
    const at = this.impact.update(dt);
    this.position.set(at.x, at.y);
    this.merges.soft = reducedMotion();

    this.time += dt;
    this.field.update(dt);
    const t = this.time;
    // the battle's own clock, between its ticks: it stops with the battle and keeps its pace
    const bt = Math.max(0, (b.time - 1 + alpha) / TICK_RATE);
    this.blows = 0;
    const w = this.world.clear();
    const u = this.under.clear();
    this.enemies.soft = reducedMotion();
    this.enemies.marks.now = t;
    this.enemies.draw(b, alpha, bt, t, w, u);
    ARMY_VIEW.on?.draw(b, alpha, t, w, u);
    this.shots.draw(b, alpha, t, w);
    for (const at of this.shots.landed) shotLanded(this.fx, this.floaters, at);
    this.cmd.drawThrown(w, t, this.shots.art);
    this.aim.draw(b);
    this.shots.art.end();
    // wall health
    const frac = Math.max(0, b.wall / b.wallMax);
    const barY = BAR_Y;
    this.tube.show(frac, this.starMark());
    const tubeEnd = F.left + Math.max(BAR_H, (F.right - F.left) * frac);
    this.wallText.update(Math.ceil(Math.max(0, b.wall) / FP), tubeEnd, isLand() ? barY + BAR_H + LAND_NUMBERS_GAP + 24 : barY - 26, isLand(), dt);

    this.fx.update(dt);
    this.scars.update(dt);
    // a revive puts the same battle back on: the wall stands whole again
    if (!b.result && this.finale.over) this.finale.clear();
    this.finale.update(dt);
    for (const p of b.pools) acidPool(this.fx.ground.g, p.x / FP, p.y / FP, BALANCE.commander.acid.radius, t, Math.min(1, p.time / TICK_RATE / 0.5));
    for (const v of b.vortices) vortexSwirl(this.fx.ground.g, v.x / FP, v.y / FP, BALANCE.skills.vortexRadius, t, Math.min(1, v.time / TICK_RATE / 0.4));
    this.floaters.update(dt);
    this.kills.update(dt);

    const g = this.grid.clear();
    const ho = this.heroOver.clear();
    this.heroArt.begin();
    this.potions.begin();
    const from = this.dragFrom;
    this.idle = from !== null || b.paused ? 0 : this.idle + dt;
    const hint = this.idle > HINT_AFTER ? mergeablePair(b) : null;
    this.drawWall(b);
    const foes = b.enemies.some((e) => e.hp > 0);
    this.heroes.draw(b, g, ho, this.heroArt, this.potions, t, bt, from, hint, foes);
    // a win's cheer: the potions hop up on the screen, on a lying field too
    const up = aside(0, 0, 0, -this.finale.hop);
    for (const l of this.hopping) l.position.set(up.x, up.y);
    this.merges.swirls(g, ho, this.heroArt, this.potions, b, this.time);
    this.cmd.aiming = this.aim.active;
    this.cmdArt.begin();
    this.cmd.draw(this.cmdOver, this.cmdArt, b, dt, this.time);
    this.cmdArt.end();
    this.heroArt.end();
    this.potions.end();

    const d = this.drag.clear();
    this.dragArt.begin();
    this.dragPotions.begin();
    const held = from !== null ? b.slots[from] : null;
    if (held) {
      const anim = this.heroes.held(this.dragPos, dt);
      drawCell(this.time, d, d, this.dragArt, this.dragPotions, held.kind, held.star, this.dragPos.x, this.dragPos.y, 1.15, 1, 0, false, () => anim);
    }
    this.merges.dives(d, this.dragArt, this.dragPotions, this.time);
    this.dragArt.end();
    this.dragPotions.end();
    keepUpright(this, this.wall, this.above);
  }

  /** An enemy's blow lands on the wall: dust and chips for the first few a frame, and a heavy
   *  one's shakes the screen a little. */
  private blow(x: number, y: number, r: number, kind: EnemyKind): void {
    if (this.blows++ >= BLOWS_PER_FRAME) return;
    wallBlow(this.fx, x, y, r, kind);
    if (HEAVY.has(kind)) this.impact.shake(2);
  }

  /** The wall from above, redrawn only when a cell is built (see drawWallTop). */
  private drawWall(b: Battle): void {
    let key = 0;
    for (let s = 0; s < SLOT_COUNT; s++) if (b.open[s]) key |= 1 << s;
    if (key === this.wallKey) return;
    this.wallKey = key;
    drawWallTop(this.wall.clear(), b);
  }

  private slotAt(e: FederatedPointerEvent): number | null {
    const p = this.toLocal(e.global);
    const col = Math.floor((p.x - G.x0) / G.cellW);
    const row = Math.floor((p.y - G.y0) / G.cellH);
    if (col < 0 || col >= G.cols || row < 0 || row >= G.rows) return null;
    return row * G.cols + col;
  }

  private onDown(e: FederatedPointerEvent): void {
    if (this.aim.down(this.battle, this.toLocal(e.global))) return;
    const s = this.slotAt(e);
    this.idle = 0;
    if (s === null || !this.battle?.slots[s] || this.battle.paused) return;
    this.dragFrom = s;
    this.dragPos = this.toLocal(e.global);
    this.heroes.drop(this.dragPos);
  }

  private onMove(e: FederatedPointerEvent): void {
    if (this.aim.active) this.aim.move(this.toLocal(e.global));
    if (this.dragFrom !== null) this.dragPos = this.toLocal(e.global);
  }

  private onUp(e: FederatedPointerEvent): void {
    this.aim.up(this.battle, this.toLocal(e.global), e.pointerType === 'mouse');
    if (this.dragFrom === null) return;
    const to = this.slotAt(e);
    const b = this.battle;
    if (to !== null && b) {
      const held = b.slots[this.dragFrom];
      const there = b.slots[to];
      if (held && b.canMerge(this.dragFrom, to)) this.merges.drop(this.dragFrom, to, held.kind, held.star, this.dragPos, this.time);
      else if (held && to !== this.dragFrom && b.isOpen(to)) {
        // moved, or swapped with the one there: each lands in its new cell
        this.heroes.moved(held.id, this.time);
        if (there) this.heroes.moved(there.id, this.time);
        const c = slotCenter(to);
        this.fx.burst(c.x, c.y + 40, 50, 0xd8c8a8, 0.25);
      }
      b.move(this.dragFrom, to);
    }
    this.dragFrom = null;
  }
}
