// The progress kept between battles, by what it does: the save itself (metaSchema.ts), the
// potions (roster.ts), the crystals (economy.ts) and what a battle is set up with from them
// (battleSetup.ts). This file only gathers them for the callers outside the sim.

import { baseSetup } from './baseSetup';
import type { BattleSetup } from './battleSetup';
export { SAVE_VERSION, WORKSHOP_IDS, SEEN_TABS, newMeta, parseMeta, type MetaSave, type ShopSave, type SeenTab, type WorkshopId } from './metaSchema';
export { maxStage } from './climb';
export { heroCost, buyHero, canLevel, raiseHero, unlockStage, unlockFloor, heroUnlocked, unlockHero } from './roster';
export { swapLineup, benched, unlockPrice, buyUnlock } from './roster';
export { workshopCost, workshopValue, buyWorkshop, runReward, applyRun, DOUBLES_PER_DAY, doublesLeft, Purse, endOffers, type RunResult, type Reward } from './economy';
export { baseSetup } from './baseSetup';
export { stageHp, heroDamage, battleSetup, type BattleSetup, type BattleModifiers } from './battleSetup';
export { FIRST_SEED, firstSeed } from './firstSeed';
export { ADS_PER_DAY, AD_CRYSTALS, CHEST_CRYSTALS, adsLeft, chestReady, claimAd, claimChest, adChestReady, claimAdChest } from './freeCrystals';

/** The setup of a battle without any progress (baseSetup.ts). Every sim module is loaded by now. */
export const BASE_SETUP: BattleSetup = baseSetup();
