import { bootFailed } from './bootFail';
import { boot } from './boot';
import { SafeStore } from './platform/types';
import { WebPlatform } from './platform/web';
import { GUEST } from './save/saveCopies';
import { keepSaves, vaultFor } from './save/saveKeeper';
import { serverBoard } from './board/serverBoard';

/** The platform once made: a start that fails after it reads the language pick from its store. */
let platform: WebPlatform | undefined;

async function start(): Promise<void> {
  platform = new WebPlatform();
  // the browser is the one owner here: our mirror and server copies beside its storage
  const url = vaultFor(false);
  const keeper = await keepSaves(platform.storage, GUEST, { url, doc: document, win: window });
  platform.storage = new SafeStore(keeper);
  platform.leaderboard = serverBoard(url, keeper, platform.name);
  await boot(platform);
}

start().catch((err) => {
  console.error(err);
  bootFailed(platform);
});
