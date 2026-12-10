// The rune button on a potion's panel (S19), under its talents' (or in their place before Lv 10):
// "Runes" with the potion's three slots small at its left, filled in their tiers' colours. Shown
// from the first rune held on (RuneSave.seen), never before.

import type { Container } from 'pixi.js';
import { t } from '../../i18n';
import type { MetaSave } from '../../sim/meta';
import { RUNE_SLOTS } from '../../sim/runeSave';
import type { HeroKind } from '../../sim/types';
import { PillButton } from '../kit';
import { runeStone } from '../runes/stone';
import type { HomeActions } from './types';

export function runeButton(box: Container, m: MetaSave, act: HomeActions, kind: HeroKind, y: number): void {
  const b = new PillButton(t('alchemy.runes'), 240, 92, 'brass', () => act.rune?.(kind), 38);
  b.label = 'runes_open';
  b.position.set(300, y);
  box.addChild(b);
  const on = m.runes.on[kind] ?? [];
  for (let i = 0; i < RUNE_SLOTS; i++) {
    const s = runeStone(on[i] ?? null, 22);
    s.position.set(300 - 120 - 34 - (RUNE_SLOTS - 1 - i) * 52, y);
    box.addChild(s);
  }
}
