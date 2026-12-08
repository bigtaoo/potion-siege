// The battle tab's sweep as the player meets it (sweepFlow.ts, view/home/sweepButton.ts): the
// real game over a stand-in Pixi app and a host whose ads answer as each test scripts them.
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { dayOf } from '../sim/daily';
import type { MetaSave } from '../sim/meta';
import { sweepPay } from '../sim/sweep';
import { BALANCE } from '../sim/types';
import { home } from './homeScreen';
import { sweepTap } from './sweepFlow';
import { buttons, englishPage, flush, tap, veteran, world, type World } from './testWorld';

beforeAll(englishPage);

const { sweeps, sweepAds } = BALANCE.shop;
const today = dayOf(new Date());

/** A veteran on stage 12 of 19 cleared, all won on three stars. */
function threeStars(edit: (m: MetaSave) => void = () => {}): MetaSave {
  const m = veteran();
  for (let i = 0; i < m.cleared; i++) m.stars.normal[i] = 3;
  m.stage = 12;
  edit(m);
  return m;
}

function open(w: World): void {
  w.game.homeUi.tab = 'battle';
  home(w.game);
}

/** Taps the sweep, then lets its flow (loaded with the tap) run out. */
async function sweepOnce(w: World, caption: string): Promise<void> {
  tap(w.stage, caption);
  for (let i = 0; i < 5; i++) await flush();
}

describe('the sweep', () => {
  it('pays the stage at once, a free one at a time, and says how many are left', async () => {
    const w = world(threeStars());
    open(w);
    const pay = sweepPay(w.game.save, 12);
    await sweepOnce(w, t('sweep.go', { n: sweeps }));
    expect(w.save().crystals).toBe(100 + pay);
    expect(w.save().sweep).toEqual({ day: today, used: 1, ads: 0 });
    expect(w.events('daily_claim')).toMatchObject([{ item: 'sweep', crystals: pay }]);
    expect(buttons(w.stage, t('sweep.go', { n: sweeps - 1 }))).toHaveLength(1);
    expect(w.save().stage).toBe(12);
  });

  it('is not on a stage short of three stars, nor on hard mode', () => {
    const caption = t('sweep.go', { n: sweeps });
    const w = world(threeStars((m) => (m.stars.normal[11] = 2)));
    open(w);
    expect(buttons(w.stage, caption)).toHaveLength(0);
    const front = world(threeStars((m) => (m.stage = 20)));
    open(front);
    expect(buttons(front.stage, caption)).toHaveLength(0);
    const hard = world(threeStars((m) => (m.stars.hardMode = true)));
    open(hard);
    expect(buttons(hard.stage, caption)).toHaveLength(0);
  });

  it('offers the ad once the free ones are used, and pays the sweep it buys when watched', async () => {
    const w = world(threeStars((m) => (m.sweep = { day: today, used: sweeps, ads: 0 })));
    open(w);
    w.host.answers = ['watched'];
    expect(buttons(w.stage, t('sweep.ad'))).toHaveLength(1);
    const ad = sweepTap(w.game, w.stage);
    expect(w.game['menu'].interactiveChildren, 'no second tap while it plays').toBe(false);
    await ad;
    expect(w.save().crystals).toBe(100 + sweepPay(w.game.save, 12));
    expect(w.save().sweep).toEqual({ day: today, used: sweeps + 1, ads: 1 });
    expect(w.game['menu'].interactiveChildren).toBe(true);
    expect(w.events('ad_result')).toEqual([{ placement: 'sweep', ok: true, stage: 12 }]);
    expect(w.events('daily_claim')).toMatchObject([{ item: 'sweep_ad' }]);
  });

  it.each(['closed', 'failed', 'broke'] as const)('pays nothing when the ad was %s, and gives the menu back', async (answer) => {
    const w = world(threeStars((m) => (m.sweep = { day: today, used: sweeps, ads: 0 })));
    open(w);
    w.host.answers = [answer];
    await sweepOnce(w, t('sweep.ad'));
    expect(w.save().crystals).toBe(100);
    expect(w.game.save.sweep.ads).toBe(0);
    expect(w.game['menu'].interactiveChildren).toBe(true);
    expect(w.game['menu'].visible).toBe(true);
    expect(w.events('ad_result')).toEqual([{ placement: 'sweep', ok: false, stage: 12 }]);
  });

  it('turns off once the day is used up: a tap says so and plays nothing', async () => {
    const used = { day: today, used: sweeps + sweepAds, ads: sweepAds };
    const w = world(threeStars((m) => (m.sweep = used)));
    open(w);
    expect(buttons(w.stage, t('sweep.ad'))).toHaveLength(0);
    tap(w.stage, t('sweep.go', { n: 0 }));
    expect(w.stage.getChildByLabel('refuse', true)).not.toBeNull();
    await sweepTap(w.game, w.stage);
    expect(w.host.rewardedCalls).toBe(0);
    expect(w.game.save.crystals).toBe(100);
  });

  it('shows no ad where none can play: the button is simply off', () => {
    const w = world(
      threeStars((m) => (m.sweep = { day: today, used: sweeps, ads: 0 })),
      (h) => (h.available = false),
    );
    open(w);
    expect(buttons(w.stage, t('sweep.ad'))).toHaveLength(0);
    expect(buttons(w.stage, t('sweep.go', { n: 0 }))).toHaveLength(1);
  });
});
