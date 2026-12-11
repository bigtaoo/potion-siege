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
  // the first battle's art and the likely language's table come in while Bridge starts (up to
  // its timeout); boot() picks both up where they are. Bridge's own language and the save can name
  // another language: boot() then fetches that one too.
  void loadArt();
  void loadLocale(detectLocale([urlSwitches(location.search).get('lang'), ...navigator.languages]));
  platform = await PlaygamaPlatform.create();
  await boot(platform);
}

start().catch((err) => {
  console.error(err);
  // Playgama keeps games out of the browser's storage (rule 3.2.1): Bridge's language or the browser's
  bootFailed(platform, () => null);
});
