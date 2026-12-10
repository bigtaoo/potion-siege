// The rig cuts the first battle does not draw: every enemy's but the grunt's and the bottles of
// the potions outside the starting lineup. A chunk of their own (later.ts loads it with the art
// tier that brings their textures), so the first frame does not wait for them.

import ANVIL from './anvil.json';
import BRUTE from './brute.json';
import CLOCK from './clock.json';
import FLYER from './flyer.json';
import GEAR_CORE from './gearCore.json';
import AMBER from './potionAmber.json';
import CHARM from './potionCharm.json';
import COMET from './potionComet.json';
import LIGHT from './potionLight.json';
import METAL from './potionMetal.json';
import POISON from './potionPoison.json';
import STONE from './potionStone.json';
import TIDE from './potionTide.json';
import UMBRA from './potionUmbra.json';
import VINE from './potionVine.json';
import WIND from './potionWind.json';
import RUNNER from './runner.json';
import TANK from './tank.json';
import TRIPOD from './tripod.json';
import TRIPOD_BARE from './tripodBare.json';
import WINDER from './winder.json';
import type { LaterCut } from './later';
import type { RigData } from './rig';

export const LATER_CUTS = {
  anvil: ANVIL,
  brute: BRUTE,
  clock: CLOCK,
  flyer: FLYER,
  gearCore: GEAR_CORE,
  potionAmber: AMBER,
  potionCharm: CHARM,
  potionComet: COMET,
  potionLight: LIGHT,
  potionMetal: METAL,
  potionPoison: POISON,
  potionStone: STONE,
  potionTide: TIDE,
  potionUmbra: UMBRA,
  potionVine: VINE,
  potionWind: WIND,
  runner: RUNNER,
  tank: TANK,
  tripod: TRIPOD,
  tripodBare: TRIPOD_BARE,
  winder: WINDER,
} as unknown as Record<LaterCut, RigData>;
