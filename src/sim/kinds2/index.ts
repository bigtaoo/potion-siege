// The lazy chunk of the new potions (tide, stone, umbra: ref/design/s18-units-batch1.md):
// importing it fills in the hooks the main chunk calls (kinds2Hooks.ts). The game loads it before
// a battle that fields one of them, as it does the army's.

import './cards';
import { K } from '../field';
import { KINDS2, KINDS2_IDS } from '../kinds2Hooks';
import { TICK_RATE } from '../math/fixed';
import { BALANCE } from '../types';
import { died, step, tick } from './ground';
import { fire, hit } from './hits';
import { pick } from './pick';
import { react } from './react';
import { N } from './state';

// their stats join the main table (which only held when they unlock), and their shot intervals
// the table field.ts built from it before them
const B = BALANCE;
for (const k of KINDS2_IDS) {
  Object.assign(B.heroes[k], N.heroes[k]);
  K.interval[k] = B.starSpeed.map((s) => Math.round((N.heroes[k].interval * TICK_RATE * 1000) / s));
}

KINDS2.on = { fire, hit, pick, react, step, tick, died };
