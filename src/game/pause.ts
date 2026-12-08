// The battle's pause: the HUD's button and a phone turned sideways open it, Resume closes it,
// Give up (a second tap within GIVE_UP_WAIT) leaves the battle for the home screen without
// booking it. The upright cover goes over everything while a phone is held sideways.

import { Container } from 'pixi.js';
import type { Game } from '../app';
import type { VolumeKind } from '../sim/soundSave';
import { moveVolume } from './volumeActions';
import { isPhone, wantsUpright } from '../view/media';
import { t } from '../i18n';
import { pausePanel, uprightCover, type PauseAbout } from '../view/pausePanel';
import { flipSwitch } from '../view/soundSwitches';
import { applyAccess } from '../view/access';
import { fitMenu, type MenuFit } from '../view/viewport';
import { home } from './homeScreen';

/** Seconds Give up waits for its second tap. */
export const GIVE_UP_WAIT = 3;

/** The pause panel and the upright cover, over everything (the Game puts it on top). */
export class PauseLayer extends Container {
  /** Seconds left for Give up's second tap; 0 when it is not waiting. */
  confirm = 0;
  readonly panel = new Container();
  readonly cover = new Container();
  /** Only a phone is held upright; a tablet plays either way round. */
  readonly phone = isPhone();
  /** The screen size the panel and the cover were laid out for. */
  size = '';
  sideways = false;

  /** `paused`: the game is on its pause screen (game/screen.ts). */
  constructor(private readonly paused: () => boolean) {
    super();
    this.addChild(this.panel, this.cover);
  }

  /** The panel is up: the battle stands still. */
  get open(): boolean {
    return this.paused();
  }
}

/** A battle the player is in and could pause (or has): a run, nothing else over it, not over. */
function pausable(g: Game): boolean {
  const b = g.battle;
  return !!(g.flow.is('battle', 'paused') && g.session.tracker && b && !b.result && !g.session.ended && !g.autoplay);
}

export function openPause(g: Game): void {
  if (g.pause.open || !pausable(g)) return;
  g.flow.go('paused');
  g.pause.confirm = 0;
  g.platform.gameplayStop();
  draw(g);
}

/** Closes the pause panel and plays on (its Resume, or the P and Esc keys). */
export function resume(g: Game): void {
  if (!g.pause.open) return;
  close(g);
  g.platform.gameplayStart();
}

function close(g: Game): void {
  g.flow.go('battle');
  g.pause.confirm = 0;
  clear(g.pause.panel);
}

function giveUp(g: Game): void {
  if (g.pause.confirm <= 0) {
    g.pause.confirm = GIVE_UP_WAIT;
    draw(g);
    return;
  }
  // the run as a quit (analytics/runTracker), then home with nothing booked
  g.perf.quit();
  g.session.tracker?.close('giveup');
  close(g);
  g.store();
  home(g);
}

/** Each frame, on the menu's fit: the panel and the cover at the screen's size, the upright
 *  cover pausing a battle under it, and Give up's wait running out. */
export function pauseFrame(g: Game, dt: number, m: MenuFit): void {
  const p = g.pause;
  p.scale.set(m.scale);
  const sideways = wantsUpright(g.app.screen.width, g.app.screen.height, p.phone);
  const size = `${Math.round(m.w)}x${Math.round(m.h)}`;
  const resized = size !== p.size;
  p.size = size;
  if (sideways !== p.sideways || (sideways && resized)) {
    p.sideways = sideways;
    clear(p.cover);
    if (sideways) p.cover.addChild(uprightCover(m));
  }
  if (sideways) openPause(g);
  // a battle that ended or went away under the panel takes it with it
  if (p.open && !pausable(g)) close(g);
  // left for another screen (the home screen, after a fault) with the panel up
  if (!p.open) return clear(p.panel);
  if (p.confirm > 0) {
    p.confirm = Math.max(0, p.confirm - dt);
    if (p.confirm === 0) draw(g);
  }
  if (resized) draw(g);
}

/** The panel again, as the save and Give up's wait now stand. */
function draw(g: Game): void {
  const p = g.pause;
  clear(p.panel);
  const m = fitMenu(g.app.screen.width, g.app.screen.height);
  // not in a new player's first battle, nor while the tutorial points
  const canGiveUp = g.save.runs > 0 && !g.session.tutorial;
  const actions = {
    resume: () => resume(g),
    flip: (which: Parameters<typeof flipSwitch>[1]) => {
      flipSwitch(g.save, which);
      g.audio.prefs(g.save.sound);
      applyAccess(g.save.sound, g.app.stage);
      g.hud.hints = g.save.sound.hints;
      g.store();
      draw(g);
    },
    volume: (which: VolumeKind, v: number, done: boolean) => moveVolume(g, which, v, done, () => draw(g)),
    giveUp: () => giveUp(g),
  };
  p.panel.addChild(pausePanel(g.save, actions, m, !!g.platform.vibrate, canGiveUp, p.confirm > 0, pauseAbout(g)));
}

/** What the battle under the panel is: its stage, endless mode or today's challenge with its modifiers. */
function pauseAbout(g: Game): PauseAbout | null {
  const b = g.battle;
  if (!b) return null;
  const ch = g.session.challenge?.ch;
  if (ch) return { title: t('challenge.banner', { n: ch.stage }), mods: ch.mods, trial: ch.trial };
  return { title: b.setup.endless ? t('endless.title') : t('stage', { n: b.setup.stage }), mods: [], trial: null };
}

function clear(c: Container): void {
  c.removeChildren().forEach((o) => o.destroy({ children: true }));
}
