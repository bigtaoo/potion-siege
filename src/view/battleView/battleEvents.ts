// Turns the battle's events into the view's short-lived effects: bursts, floaters, shakes, scars
// and the commander's throws. BattleView.react hands each frame's events here; split from
// BattleView.ts, which keeps the layers, the drawing and the touches.

import { t as tr } from '../../i18n';
import { slotCenter, type Battle } from '../../sim/battle';
import { FP, TICK_RATE } from '../../sim/math/fixed';
import { BALANCE, type BattleEvent } from '../../sim/types';
import { loadField, potionLook } from '../art';
import { HIT_TIME, beamLine, chainBolt, glassShards, gustWave, hitEffect, pushLines, rewindWave } from '../effects';
import { throwingHand } from '../potion';
import { COLORS } from '../ui';
import { DESIGN_W } from '../viewport';
import { starGrow } from '../starForm';
import { ARMY_VIEW } from '../armyView';
import { badgeAt, commanderMid, type CommanderArt } from './commander';
import { SPELL_COLOR, SPELL_WORD } from './spellLook';
import type { EnemyLayer } from './enemies';
import { acidSplash, flaskBurst, frostBurst, landingMark } from './castFx';
import { fieldOf, type FieldArt } from './field';
import { FIGURE_HEIGHT } from './figures';
import { FLIGHT, type HeroCells } from './heroCells';
import type { Floaters } from './floaters';
import type { KillFx } from './killFx';
import type { ReactionFx } from './reactionFx';
import type { FxLayer } from './fxLayer';
import { HITSTOP, SHAKE_MAX, type Impact } from './impact';
import { hitFx } from './fxBits';
import { killBurst } from './impactKill';
import { SCAR_OF, type Scars } from './impactScars';
import type { Finale } from './impactFinale';
import type { MergeAnims } from './merges';
import type { ShotLayer } from './shots';
import { WALL_TOP } from './wall';

const F = BALANCE.field;

/** What of BattleView the events act on; `battle` and `time` are read when each event is. */
export interface EventScene {
  readonly battle: Battle | null;
  readonly time: number;
  readonly field: FieldArt;
  readonly enemies: EnemyLayer;
  readonly scars: Scars;
  readonly fx: FxLayer;
  readonly heroes: HeroCells;
  readonly shots: ShotLayer;
  readonly floaters: Floaters;
  readonly impact: Impact;
  readonly kills: KillFx;
  readonly cmd: CommanderArt;
  readonly merges: MergeAnims;
  readonly finale: Finale;
  readonly reactions: ReactionFx;
}

/** Turns battle events into short-lived effects. */
export function reactTo(this: EventScene, events: BattleEvent[]): void {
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
        killBurst(
          this.fx,
          ev.x,
          ev.y,
          ev.boss ? 'boss' : this.battle && this.enemies.marks.diedElite(ev.kind, ev.x, ev.y, this.battle.enemies) ? 'elite' : 'plain',
        );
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
