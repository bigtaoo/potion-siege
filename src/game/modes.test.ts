// Today's challenge's second go (modes.ts), bought with a rewarded ad that can be watched,
// closed early or break: the real game over a stand-in Pixi app.
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { dayOf } from '../sim/daily';
import { challengeAd, playChallenge } from './modes';
import { home } from './homeScreen';
import { englishPage, flush, tap, veteran, world } from './testWorld';

beforeAll(englishPage);

describe("the challenge's second go", () => {
  const used = () => {
    const m = veteran();
    const today = dayOf(new Date());
    m.challenge.date = today;
    m.challenge.attempts = 1;
    return m;
  };

  it('starts the retry when the ad was watched', async () => {
    const w = world(used());
    home(w.game, 'challenge');
    w.host.answers = ['watched'];
    tap(w.stage, t('challenge.retry'));
    await flush();
    expect(w.game.session.challenge).not.toBeNull();
    expect(w.game['menu'].visible).toBe(false);
    expect(w.save().challenge.attempts).toBe(1); // the retry is charged when it settles
  });

  it.each(['closed', 'broke'] as const)('stays home with the retry still on offer when the ad was %s', async (answer) => {
    const w = world(used());
    home(w.game, 'challenge');
    w.host.answers = [answer];
    tap(w.stage, t('challenge.retry'));
    await flush();
    expect(w.game.session.challenge).toBeNull();
    expect(w.game['menu'].visible).toBe(true);
    expect(w.game['menu'].interactiveChildren).toBe(true);
    expect(w.save().challenge.attempts).toBe(1);
  });

  it('starts no free go once the day has had it, whatever calls it', () => {
    const w = world(used());
    home(w.game, 'challenge');
    playChallenge(w.game, false);
    expect(w.game.session.challenge).toBeNull();
    expect(w.game['menu'].visible).toBe(true);
    expect(w.events('challenge_start')).toEqual([]);
  });

  it('leaves the screen alone for an ad that was closed with the menu already gone', async () => {
    const w = world(used());
    w.game['menu'].visible = false;
    w.host.answers = ['closed'];
    await challengeAd(w.game);
    expect(w.game['menu'].visible).toBe(false);
    expect(w.game['menu'].interactiveChildren).toBe(true);
    expect(w.events('ad_challenge')).toEqual([{ ok: false }]);
  });

  it('starts a retry left midway again without another ad', async () => {
    const m = used();
    m.challenge.paid = m.challenge.date;
    const w = world(m);
    home(w.game, 'challenge');
    tap(w.stage, t('challenge.go'));
    await flush();
    expect(w.game.session.challenge).not.toBeNull();
    expect(w.events('ad_challenge')).toEqual([]);
    expect(w.events('challenge_start')).toMatchObject([{ ad: true }]);
  });
});
