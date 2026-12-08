import { bootFailed } from './bootFail';
import { boot } from './boot';
import { urlSwitches } from './core/switches';
import { detectLocale, loadLocale } from './i18n';
import { CrazyGamesPlatform } from './platform/crazygames/CrazyGamesPlatform';
import type { Platform } from './platform/types';
import { loadArt } from './view/art';

/** The platform once made: a start that fails after it reads the language pick from its store. */
let platform: Platform | undefined;

async function start(): Promise<void> {
  // the first battle's art and the likely language's table come in while the SDK starts (up to
  // its timeout); boot() picks both up where they are. The SDK's own locale and the save can name
  // another language: boot() then fetches that one too.
  void loadArt();
  void loadLocale(detectLocale([urlSwitches(location.search).get('lang'), ...navigator.languages]));
  platform = await CrazyGamesPlatform.create();
  await boot(platform);
}

start().catch((err) => {
  console.error(err);
  bootFailed(platform);
});
