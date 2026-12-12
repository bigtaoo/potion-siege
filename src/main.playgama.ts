import { bootFailed } from './bootFail';
import { boot } from './boot';
import { urlSwitches } from './core/switches';
import { detectLocale, loadLocale } from './i18n';
import { PlaygamaPlatform } from './platform/playgama/PlaygamaPlatform';
import type { Platform } from './platform/types';
import { loadArt } from './view/art';

/** The platform once made: a start that fails after it reads the language pick from its store. */
let platform: Platform | undefined;

async function start(): Promise<void> {
  // the first battle's art comes in while Bridge starts (up to its timeout); boot() picks it up where
  // it is. The language is Bridge's or the save's pick, never the browser's (rule 3.4.2): boot()
  // fetches its table once Bridge is up; English, the fallback, is built in.
  void loadArt();
  const asked = urlSwitches(location.search).get('lang');
  if (asked) void loadLocale(detectLocale([asked]));
  platform = await PlaygamaPlatform.create();
  await boot(platform);
}

start().catch((err) => {
  console.error(err);
  // Playgama keeps games out of the browser's storage (rule 3.2.1), and its language is Bridge's or
  // English (rule 3.4.2), never the browser's
  bootFailed(platform, () => null, () => []);
});
