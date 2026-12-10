// The runes as the player meets them (runeFlow.ts): the drops a battle queued rolled and shown
// coming home, before the chests; the rune panel opened; and each tap in it saved. The real game
// over a stand-in Pixi app (testWorld.ts).
import '../view/layout/measure';
import { beforeAll, describe, expect, it } from 'vitest';
import { queueChest } from '../sim/cardSave';
import { gameDay } from '../sim/daily';
import type { MetaSave } from '../sim/meta';
import { queueRune } from '../sim/runeSave';
import { runeOf } from '../sim/runeCodes';
import { CardShow } from '../view/reward/cardShow';
import { RuneShow } from '../view/reward/runeShow';
import './chestFlow'; // fetched already, as the rune chunk is: a frame's flush is enough for either
import { home } from './homeScreen';
import { openRunes, rollWaiting, runeTap } from './runeFlow';
import { englishPage, flush, veteran, world, type World } from './testWorld';

beforeAll(englishPage);

async function homeWith(edit: (m: MetaSave) => void = () => {}): Promise<World> {
  const m = veteran();
  m.daily.lastClaim = gameDay(m, new Date());
  edit(m);
  const w = world(m);
  w.game.homeUi.tab = 'battle';
  home(w.game);
  await frame(w);
  return w;
}

/** A home frame, and the chunks it may fetch. */
async function frame(w: World): Promise<void> {
  w.game['tick'](0);
  for (let i = 0; i < 8; i++) await flush();
}

const playing = (w: World) => w.game['reward'].playing;

describe('the rune drops coming home', () => {
  it('rolls the drops waiting into the bag and shows them, the chests after', async () => {
    const w = await homeWith((m) => {
      queueRune(m.runes, 0);
      queueRune(m.runes, 2);
      queueChest(m, 'wood');
    });
    expect(playing(w)).toBeInstanceOf(RuneShow);
    const m = w.save();
    expect(m.runes.pending).toEqual([]);
    expect(m.runes.bag).toHaveLength(2);
    expect(m.runes.seen).toBe(true);
    expect(m.cards.pending).toHaveLength(1);
    expect(w.events('rune')).toHaveLength(2);
    w.game['reward'].skip();
    await frame(w);
    expect(playing(w)).toBeInstanceOf(CardShow);
  });

  it('rolls nothing with no drop waiting, or away from home', async () => {
    const w = await homeWith();
    expect(await rollWaiting(w.game)).toBe(false);
    queueRune(w.game.save.runes, 0);
    w.game.newBattle('again');
    expect(await rollWaiting(w.game)).toBe(false);
    expect(w.game.save.runes.pending).toHaveLength(1);
  });
});

describe('the rune panel', () => {
  it('opens on a potion with its words, and saves each tap', async () => {
    const w = await homeWith((m) => {
      m.runes.seen = true;
      m.runes.bag = [runeOf(0, 0), runeOf(1, 0), runeOf(2, 1)];
      m.cards.shards = 100;
    });
    await openRunes(w.game, 'fire');
    expect(w.game.homeUi.panel).toBe('runes_fire');
    runeTap(w.game, 'fire', 'fit', { i: 0 });
    expect(w.save().runes.on.fire).toEqual([runeOf(0, 0)]);
    runeTap(w.game, 'fire', 'refine', { kind: 'fire', i: 0 });
    expect(w.save().runes.on.fire).toEqual([runeOf(0, 1)]);
    expect(w.save().cards.shards).toBe(70);
    runeTap(w.game, 'fire', 'dismantle', { i: 1 });
    expect(w.save().runes.bag).toEqual([runeOf(1, 0)]);
    expect(w.save().cards.shards).toBe(85);
    runeTap(w.game, 'fire', 'off', { kind: 'fire', i: 0 });
    expect(w.save().runes.on.fire ?? []).toEqual([]);
    expect(w.events('rune_op').map((e) => e.op)).toEqual(['fit', 'refine', 'dismantle', 'off']);
  });

  it('does nothing for a rune that is not there, or an op the place does not take', async () => {
    const w = await homeWith((m) => (m.runes.bag = [runeOf(0, 0)]));
    runeTap(w.game, 'fire', 'fit', { i: 5 });
    runeTap(w.game, 'fire', 'off', { i: 0 });
    runeTap(w.game, 'fire', 'dismantle', { kind: 'fire', i: 0 });
    runeTap(w.game, 'fire', 'nope' as never, { i: 0 });
    expect(w.save().runes.bag).toEqual([runeOf(0, 0)]);
    expect(w.events('rune_op')).toEqual([]);
  });
});
