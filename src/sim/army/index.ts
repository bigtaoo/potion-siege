// The lazy chunk of the new army and the stage goals: importing it fills in the hooks the main
// chunk calls (armyHooks.ts). The game loads it before a battle past chapter 1 or an endless run.

import { ARMY } from '../armyHooks';
// S18's potions (tide, stone, umbra) ride in this chunk: it fills their hooks (kinds2Hooks.ts)
import '../kinds2';
import { RESIST } from '../enemies';
import { K } from '../field';
import { perTick } from '../math/fixed';
import { BALANCE } from '../types';
import A from './army.json';
import { end, front, goal, goalTick, waves } from '../goals';
import { kinds, plan } from './plan';
import { arm, died, plate, wayTick } from './ways';

// the new kinds' stats, their bite at the wall, the wind's push on them and their resistances
// join the main tables, which the main chunk built before them (field.ts K among them)
Object.assign(BALANCE.enemies, A.enemies);
Object.assign(BALANCE.heroes.wind.weight, A.push);
Object.assign(RESIST, A.resist);
for (const [k, e] of Object.entries(A.enemies)) (K.wallDps as Record<string, number>)[k] = perTick(e.wallDps);

ARMY.on = {
  plan,
  kinds,
  spawn: (_b, e) => arm(e),
  tick: (b, e) => (b.goal !== null && goalTick(b, e)) || (!!e.army && wayTick(b, e)),
  plate,
  died,
  front,
  goal,
  waves,
  end,
};
