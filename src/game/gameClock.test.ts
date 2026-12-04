// The game's clock (Game.now, read by Game.today): the tests' world can fix it, and the flows
// that count by the day (the daily roll, the shop's ads, today's challenge) read it instead of
// the machine's time.
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import { dayOf } from '../sim/daily';
import { adsLeft, ADS_PER_DAY } from '../sim/meta';
import { shopAd } from './homeActions';
import { englishPage, veteran, world } from './testWorld';

beforeAll(englishPage);

const MAY_6 = new Date(2031, 4, 6, 12);
const MAY_7 = new Date(2031, 4, 7, 12);

describe('the game clock', () => {
  it('reads real time unless the world fixes it', () => {
    expect(world().game.today()).toBe(dayOf(new Date()));
  });

  it('a fixed clock is the day the game starts on and rolls its daily tasks for', () => {
    const w = world(veteran(), () => {}, 'speed=200', MAY_6);
    expect(w.game.today()).toBe('2031-05-06');
    expect(w.game.save.daily.day).toBe('2031-05-06');
  });

  it('the shop ad counts against the clock’s day, and a new day gives them back', async () => {
    const w = world(veteran(), () => {}, 'speed=200', MAY_6);
    w.host.answers = ['watched'];
    await shopAd(w.game);
    expect(w.game.save.shop.adDay).toBe('2031-05-06');
    expect(adsLeft(w.game.save, w.game.today())).toBe(ADS_PER_DAY - 1);
    w.game.now = () => MAY_7;
    expect(w.game.today()).toBe('2031-05-07');
    expect(adsLeft(w.game.save, w.game.today())).toBe(ADS_PER_DAY);
  });

  it('a clock turned back keeps the latest day the save has seen', () => {
    const w = world(veteran(), () => {}, 'speed=200', MAY_7);
    w.game.now = () => MAY_6;
    expect(w.game.today()).toBe('2031-05-07');
  });
});
