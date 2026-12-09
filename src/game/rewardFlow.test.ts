import '../view/layout/measure';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Text } from 'pixi.js';
import { formatAmount, t } from '../i18n';
import { buy } from './homeActions';
import { home } from './homeScreen';
import {
  calm,
  chestOf,
  claimFrom,
  pageMiddle,
  REWARD_SOUNDS,
  revealLater,
  revealWaiting,
  rewardFrame,
  rewardSound,
  showClaim,
  showUnlock,
} from './rewardFlow';
import { englishPage, texts, world } from './testWorld';
import { CHEST_OPEN, UNLOCK } from '../audio/cues';
import { parseMeta } from '../sim/metaSchema';

beforeAll(englishPage);

describe('which show plays for what', () => {
  it('opens a chest for the shop’s free chest, a chapter’s and a star chest, and flies crystals for the rest', () => {
    expect(chestOf('shop_chest')).toBe('free');
    expect(chestOf('chapter_2')).toBe('chapter');
    expect(chestOf('starChest_24')).toBe('star');
    for (const item of ['login', 'gift', 'task_win', 'ach_merge', 'welcome']) expect(chestOf(item)).toBeNull();
  });

  it('sounds each cue through the S06 cues, and nothing where no sound is set', () => {
    const cue = vi.fn();
    const g = { audio: { cue } } as never;
    for (const cue of Object.keys(REWARD_SOUNDS) as (keyof typeof REWARD_SOUNDS)[]) rewardSound(g, cue);
    const set = Object.values(REWARD_SOUNDS).filter(Boolean);
    expect(cue.mock.calls.map((c) => c[0])).toEqual(set);
    expect(REWARD_SOUNDS.chestOpen).toBe(CHEST_OPEN);
    expect(REWARD_SOUNDS.unlock).toBe(UNLOCK);
    expect(REWARD_SOUNDS.star?.id).toBe('star');
  });

  it('plays calm with the shake setting off', () => {
    const w = world();
    w.game.save.sound.shake = false;
    expect(calm(w.game)).toBe(true);
    w.game.save.sound.shake = true;
    expect(calm(w.game)).toBe(false);
  });
});

describe('a claim’s show', () => {
  it('plays only over the home screen, and only for crystals', () => {
    const w = world();
    home(w.game);
    showClaim(w.game, 'gift', 0, { x: 0, y: 0 });
    expect(w.game.reward.playing).toBeNull();
    w.game.flow.go('battle');
    showClaim(w.game, 'gift', 30, { x: 0, y: 0 });
    expect(w.game.reward.playing).toBeNull();
  });

  it('lands the one before at once on claims tapped in a row: each purse amount shows, nothing waits', () => {
    const w = world();
    home(w.game);
    const start = w.game.save.crystals;
    w.game.save.crystals += 30;
    showClaim(w.game, 'login', 30, { x: 100, y: 100 });
    const first = w.game.reward.playing!;
    w.game.save.crystals += 80;
    showClaim(w.game, 'shop_chest', 80, { x: 100, y: 100 });
    expect(first.destroyed).toBe(true);
    expect(texts(w.stage)).toContain(formatAmount(start + 30));
    expect(w.game.reward.playing!.label).toBe('chestShow');
    w.game.reward.skip();
    expect(texts(w.stage)).toContain(formatAmount(start + 110));
  });

  it('lands on the save’s amount when crystals change under a show with no tap to land it', () => {
    const w = world();
    home(w.game);
    w.game.save.crystals += 30;
    showClaim(w.game, 'login', 30, { x: 100, y: 100 });
    // spent while the crystals fly, the page drawn again
    w.game.save.crystals -= 20;
    home(w.game);
    w.game.reward.update(0.3);
    w.game.reward.skip();
    const count = w.game.menu.getChildByLabel('purseCount', true) as Text;
    expect(count.text).toBe(formatAmount(w.game.save.crystals));
  });

  it('flies from where the button stands on the page, else the page’s middle', () => {
    const w = world();
    home(w.game);
    const fit = w.game.homeUi.menuFit!;
    expect(pageMiddle(w.game)).toEqual({ x: fit.w / 2, y: fit.h / 2 });
    expect(claimFrom(w.game)).toEqual(pageMiddle(w.game));
    const purse = w.game.menu.getChildByLabel('purse', true)!;
    const at = claimFrom(w.game, purse);
    expect(at.x).toBeCloseTo(w.game.menu.toLocal(purse.getGlobalPosition()).x);
    w.game.homeUi.menuFit = null;
    expect(pageMiddle(w.game)).toEqual({ x: 0, y: 0 });
  });
});

describe('a new potion’s reveal', () => {
  it('plays over the home screen when a potion is bought, its name on the page', () => {
    const w = world();
    home(w.game);
    buy(w.game, true, 'unlock_ice');
    const show = w.game.reward.playing!;
    expect(show.label).toBe('unlockShow');
    expect(texts(show)).toContain(t('hero.ice'));
    w.game.flow.go('battle');
    showUnlock(w.game, 'fire');
    expect(w.game.reward.playing).toBe(show);
  });

  it('waits in the save for the next home screen after a stage unlocks potions, and shows the first', () => {
    const w = world();
    w.game.save.unlocked = ['metal', 'light'];
    revealLater(w.game, []);
    revealWaiting(w.game);
    expect(w.game.reward.playing).toBeNull();
    revealLater(w.game, ['metal']);
    revealLater(w.game, ['light', 'metal']);
    expect(w.game.save.reveal).toEqual(['metal', 'light']);
    // a reload on the result board keeps them
    expect(parseMeta(JSON.stringify(w.game.save)).reveal).toEqual(['metal', 'light']);
    // on the home screen already: they wait on, for the way back to it
    home(w.game);
    expect(w.game.reward.playing).toBeNull();
    w.game.flow.go('battle');
    home(w.game);
    const show = w.game.reward.playing!;
    expect(show.label).toBe('unlockShow');
    expect(texts(show)).toContain(t('hero.metal'));
    expect(w.game.save.reveal).toEqual([]);
    w.game.reward.skip();
    // shown once
    revealWaiting(w.game);
    expect(w.game.reward.playing).toBeNull();
  });

  it('reveals no potion that is no longer open, and a stored list keeps only open ones', () => {
    const w = world();
    w.game.save.reveal = ['vine'];
    home(w.game);
    w.game.reward.skip();
    w.game.flow.go('battle');
    home(w.game);
    expect(w.game.reward.playing).toBeNull();
    expect(w.game.save.reveal).toEqual([]);
    expect(parseMeta(JSON.stringify({ unlocked: ['vine'], reveal: ['vine', 'light', 'junk'] })).reveal).toEqual(['vine']);
  });
});

describe('each frame', () => {
  it('scales the layer as the menu and lands a show when the home screen goes', () => {
    const w = world();
    home(w.game);
    w.game.save.crystals += 30;
    showClaim(w.game, 'gift', 30, { x: 0, y: 0 });
    rewardFrame(w.game, { scale: 0.5, w: 1200, h: 2000 }, 0.1);
    expect(w.game.reward.scale.x).toBe(0.5);
    expect(w.game.reward.playing).not.toBeNull();
    w.game.flow.go('battle');
    rewardFrame(w.game, { scale: 0.5, w: 1200, h: 2000 }, 0.1);
    expect(w.game.reward.playing).toBeNull();
  });

  it('holds the show still under the pause panel', () => {
    const w = world();
    home(w.game);
    w.game.save.crystals += 30;
    showClaim(w.game, 'gift', 30, { x: 0, y: 0 });
    const show = w.game.reward.playing!;
    const paused = vi.spyOn(w.game.pause, 'open', 'get').mockReturnValue(true);
    rewardFrame(w.game, { scale: 0.5, w: 1200, h: 2000 }, 0.1);
    expect(show.time).toBe(0);
    paused.mockReturnValue(false);
    rewardFrame(w.game, { scale: 0.5, w: 1200, h: 2000 }, 0.1);
    expect(show.time).toBeCloseTo(0.1);
  });
});
