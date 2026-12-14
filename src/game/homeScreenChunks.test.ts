// The home screen's buttons that hand off to a chunk out of the main one (homeScreen.ts): the shop,
// friends, the live panels, the runes, the chests and the sweep, and the alchemy's acts; the
// friend's invite asked on entering, and the event pill's clock put right once a minute.
import '../view/layout/measure';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { gameDay } from '../sim/daily';
import type { HomeActions } from '../view/Home';
import { home, homeFrame } from './homeScreen';
import { englishPage, flush, veteran, world } from './testWorld';

const m = vi.hoisted(() => {
  const calls: string[] = [];
  /** A chunk whose every export records its name when called. */
  const note = (name: string, a: unknown[]) => void calls.push(`${name}${a.length > 1 ? `:${String(a[1])}` : ''}`);
  const fake = () => new Proxy({}, { get: (_, k) => (...a: unknown[]) => note(String(k), a) });
  const lazy = () => ({ use: (fn: (x: unknown) => void) => fn(fake()), quiet: (fn: (x: unknown) => void) => fn(fake()) });
  /** A module of the named exports, each recording its name when called. */
  const mod = (...names: string[]) => Object.fromEntries(names.map((n) => [n, (...a: unknown[]) => note(n, a)]));
  return { calls, fake, lazy, mod, act: null as HomeActions | null };
});

vi.mock('../shop/lazy', () => ({ shop: m.lazy().use, shopQuiet: m.lazy().quiet }));
vi.mock('../social/lazy', () => ({ social: m.lazy().use, socialQuiet: m.lazy().quiet }));
vi.mock('../live/lazy', () => ({ live: m.lazy().use, liveQuiet: m.lazy().quiet, LIVE_FROM: 7 }));
vi.mock('./chestFlow', () => m.mod('fillCards', 'adChest'));
vi.mock('./runeFlow', () => m.mod('runeTap', 'openRunes'));
vi.mock('./sweepFlow', () => m.mod('sweepTap'));
vi.mock('./alchemyActions', () => ({
  doRebrew: () => m.calls.push('rebrew'),
  doPerk: (_g: unknown, id: string) => m.calls.push(`perk:${id}`),
  doClaimWeek: (_g: unknown, id: string) => m.calls.push(`week:${id}`),
}));
vi.mock('../view/Home', async (actual) => {
  const real = await actual<typeof import('../view/Home')>();
  return {
    ...real,
    buildHome: (...a: Parameters<typeof real.buildHome>) => {
      m.act = a[1];
      return real.buildHome(...a);
    },
  };
});

beforeAll(englishPage);

function at(payments: boolean, name = 'test') {
  m.calls.length = 0;
  const save = veteran();
  save.daily.lastClaim = gameDay(save, new Date());
  const w = world(save, (h) => {
    Object.defineProperty(h, 'name', { value: name });
    Object.assign(h, { payments, leaderboard: { submit() {}, top: async () => null } });
  });
  home(w.game);
  return { w, act: m.act! };
}

describe('the home screen buttons that load a chunk', () => {
  it('opens the web shop on its tab where the host sells, buys and restores through it', async () => {
    const { act } = at(true);
    act.tab('shop');
    act.buyItem!('starter');
    act.restoreItems!();
    await flush();
    expect(m.calls).toEqual(expect.arrayContaining(['open', 'buyItem:starter', 'restore']));
    const bare = at(false);
    bare.act.tab('shop');
    expect(m.calls).not.toContain('open');
  });

  it('opens the live panels, the runes, the chests and the sweep through their chunks', async () => {
    const { act } = at(false);
    act.live!('pass');
    act.rune!('fire');
    act.rune!('fire', 'refine' as never, {} as never);
    act.fillCards!('fire');
    act.adChest!();
    act.sweep!(undefined as never);
    await flush();
    expect(m.calls).toEqual(
      expect.arrayContaining(['liveOpen:pass', 'openRunes:fire', 'runeTap:fire', 'fillCards:fire', 'adChest', 'sweepTap:undefined']),
    );
  });

  it('hands the alchemy’s rebrew, perk and week claim on', () => {
    const { act } = at(false);
    act.rebrew!();
    act.perk!('crit' as never);
    act.claimWeek!('w1' as never, {} as never);
    expect(m.calls).toEqual(expect.arrayContaining(['rebrew', 'perk:crit', 'week:w1']));
  });

  it('opens friends where our board keeps the save, and asks a CrazyGames invite on entering', () => {
    const { act } = at(false, 'crazygames');
    expect(m.calls).toContain('inviteAsk');
    act.social?.();
    expect(m.calls).toContain('openSocial');
  });

  it('puts the event pill’s clock right once a minute on the home', () => {
    const { w } = at(false);
    w.game.homeUi.live = { pill: true } as never;
    w.game.homeUi.liveAt = 0;
    homeFrame(w.game, 30);
    expect(m.calls).not.toContain('liveTick');
    homeFrame(w.game, 31);
    expect(m.calls).toContain('liveTick');
    expect(w.game.homeUi.liveAt).toBe(0);
  });
});
