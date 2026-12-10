// The runes on the home screen (S19), a chunk of its own with their rules (sim/runeRoll.ts), their
// words (view/runes/text.ts) and the drop show (view/reward/runeShow.ts): the drops a battle
// queued rolled into the bag and shown once no other show plays (homeScreen.ts homeFrame), the
// rune panel opened, and what its taps do.

import type { Game } from '../app';
import { dismantle, equip, refine, rollPending, runeAt, unequip, type RuneAt } from '../sim/runeRoll';
import type { HeroKind } from '../sim/types';
import type { RuneOp } from '../view/home/types';
import { RuneShow } from '../view/reward/runeShow';
import { loadRuneText } from '../view/runes/text';
import type { HomeTaps } from './homeActions';
import { calm, fitLayer } from './rewardFlow';

/** Rolls every drop waiting into the bag and plays them as one show over the home screen, its
 *  page drawn again first (a potion panel's rune button shows from the first). Whether one began. */
export async function rollWaiting(g: HomeTaps): Promise<boolean> {
  await loadRuneText();
  if (!g.flow.home || g.save.runes.pending.length === 0 || g.reward.playing) return false;
  const drops = rollPending(g.save);
  g.store();
  if (drops.length === 0) return false;
  for (const d of drops) g.analytics.track('rune', { rune: d.rune, row: d.row, gone: d.gone ?? -1, run: g.save.runs });
  g.showHome(g.homeUi.panel);
  fitLayer(g);
  g.reward.play(new RuneShow(drops, calm(g)));
  return true;
}

/** Opens `kind`'s rune panel, its words fetched first. */
export async function openRunes(g: Pick<Game, 'flow' | 'showHome'>, kind: HeroKind): Promise<void> {
  await loadRuneText();
  if (g.flow.home) g.showHome(`runes_${kind}`);
}

/** A tap in `kind`'s rune panel: the rune at `at` fitted (from the bag), taken off (from the
 *  potion), refined or dismantled (from the bag); the panel drawn again when it changed. */
export function runeTap(g: Pick<Game, 'save' | 'store' | 'analytics' | 'flow' | 'showHome'>, kind: HeroKind, op: RuneOp, at: RuneAt): void {
  const s = g.save.runes;
  const rune = runeAt(s, at);
  if (rune === undefined) return;
  let ok: boolean;
  switch (op) {
    case 'fit':
      ok = !at.kind && equip(s, kind, at.i);
      break;
    case 'off':
      ok = !!at.kind && unequip(s, at.kind, at.i);
      break;
    case 'refine':
      ok = refine(g.save, at);
      break;
    case 'dismantle':
      ok = !at.kind && dismantle(g.save, at.i) > 0;
      break;
    default:
      ok = false;
  }
  if (!ok) return;
  g.store();
  g.analytics.track('rune_op', { op, kind, rune, shards: g.save.cards.shards, run: g.save.runs });
  if (g.flow.home) g.showHome(`runes_${kind}`);
}
