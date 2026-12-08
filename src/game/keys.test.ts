// The desktop keys (keys.ts): a battle played to its end with the keyboard alone, each key going
// the way its tap goes, the offer's cards on 1/2/3, P and Esc for the pause, Esc for a panel.
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { hashBattle } from '../sim/hash';
import { playReplay, takeReplay } from '../sim/replay';
import { newMeta } from '../sim/meta';
import type { Enemy } from '../sim/types';
import { home } from './homeScreen';
import { KEY_LIST, keyCap } from '../view/keyList';
import { claimed } from './homeActions';
import { pressKey, typing } from './keys';
import { englishPage, play, veteran, world, type World } from './testWorld';

beforeAll(englishPage);

function on(stage: number): World {
  const m = veteran();
  m.stage = stage;
  return world(m, () => {}, 'speed=1');
}

describe('the keyboard alone', () => {
  it('plays a battle to its result: summons, upgrades, casts and picks cards, and it replays to its hash', () => {
    const w = on(3);
    play(w);
    const g = w.game;
    const b = g['battle']!;
    let picks = 0;
    for (let i = 0; i < 30_000 && !g.session.ended; i++) {
      if (g['overlay'].visible && (b.choices || b.catalystChoices)) {
        expect(pressKey(g, 'Digit2')).toBe(true);
        picks++;
      }
      pressKey(g, 'Space');
      pressKey(g, 'KeyU');
      pressKey(g, ['Digit1', 'Digit2', 'Digit3'][i % 3]!);
      g['tick'](1 / 30);
    }
    expect(b.result).not.toBeNull();
    expect(b.summons).toBeGreaterThan(5);
    expect(b.casts).toBeGreaterThan(0);
    expect(picks).toBeGreaterThan(0);
    const r = takeReplay(b);
    expect(hashBattle(playReplay(r))).toBe(r.hash);
  });

  it('casts the second and third key at the enemy nearest the wall and at the toughest', () => {
    const w = on(20);
    play(w);
    const b = w.game['battle']!;
    for (let i = 0; i < 3000 && b.enemies.filter((e) => e.hp > 0).length < 3; i++) w.game['tick'](1 / 30);
    const live = () => b.enemies.filter((e) => e.hp > 0);
    const front = live().reduce((a: Enemy, e) => (e.y > a.y ? e : a));
    b.charge = 1e9;
    expect(pressKey(w.game, 'Digit2')).toBe(true);
    expect(b.flasks[b.flasks.length - 1]).toMatchObject({ x: front.x });
    const tough = live().reduce((a: Enemy, e) => (e.hp > a.hp ? e : a));
    b.charge = 1e9;
    expect(pressKey(w.game, 'Digit3')).toBe(true);
    expect(b.flasks[b.flasks.length - 1]).toMatchObject({ x: tough.x });
  });

  it('pauses on P and plays on with P or Esc; S steps the speed', () => {
    const w = on(20);
    play(w);
    const g = w.game;
    expect(pressKey(g, 'KeyP')).toBe(true);
    expect(g.pause.open).toBe(true);
    expect(pressKey(g, 'Space')).toBe(false);
    expect(pressKey(g, 'Escape')).toBe(true);
    expect(g.pause.open).toBe(false);
    pressKey(g, 'KeyP');
    pressKey(g, 'KeyP');
    expect(g.pause.open).toBe(false);
    expect(pressKey(g, 'KeyS')).toBe(true);
    expect(g.hud.speed).toBe(2);
  });

  it('closes a panel over the home screen on Esc, and takes no battle keys there', () => {
    const w = on(20);
    const g = w.game;
    home(g, 'settings');
    expect(g.homeUi.panel).toBe('settings');
    expect(pressKey(g, 'Space')).toBe(false);
    expect(pressKey(g, 'Escape')).toBe(true);
    expect(g.homeUi.panel).toBeNull();
    expect(pressKey(g, 'Escape')).toBe(false);
  });

  it('skips a chest show on Esc, as a tap does, and leaves the panel under it', () => {
    const w = on(20);
    const g = w.game;
    home(g, 'settings');
    claimed(g, 'starChest_1', 80, 'settings');
    expect(g.reward.blocking).toBe(true);
    expect(pressKey(g, 'Space')).toBe(false);
    expect(pressKey(g, 'Escape')).toBe(true);
    expect([g.reward.playing, g.homeUi.panel]).toEqual([null, 'settings']);
  });

  it('leaves S alone in the first battle, where there is no speed button', () => {
    const w = world(newMeta(), () => {}, 'speed=1');
    play(w);
    expect(pressKey(w.game, 'KeyS')).toBe(false);
    expect(w.game.hud.speed).toBe(1);
  });

  it('takes no keys typed into a text box (the result screen feedback)', () => {
    expect(typing({ tagName: 'TEXTAREA' } as never)).toBe(true);
    expect(typing({ tagName: 'INPUT' } as never)).toBe(true);
    expect(typing({ tagName: 'DIV', isContentEditable: true } as never)).toBe(true);
    expect(typing({ tagName: 'CANVAS', isContentEditable: false } as never)).toBe(false);
    expect(typing(null)).toBe(false);
  });

  it('lists every key with words in English', () => {
    for (const [cap, words] of KEY_LIST) {
      expect(t(words)).not.toBe(words);
      expect(keyCap(cap)).not.toContain('comfort.');
    }
  });
});
