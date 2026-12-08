// The lazy chunk of the new army and the stage goals: importing it fills in the hooks the main
// chunk calls (armyHooks.ts). The game loads it before a battle past chapter 1 or an endless run.

import { ARMY } from '../armyHooks';
import { end, front, goal, goalTick, waves } from '../goals';
import { kinds, plan } from './plan';
import { arm, died, plate, wayTick } from './ways';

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
