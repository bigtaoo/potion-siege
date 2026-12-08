import { IosPlatform } from './platform/ios/IosPlatform';
import { runShell } from './shellMain';

// iOS entry (vite.ios.config.js swaps it in): the build the Capacitor shell packages (docs/ios.md).
runShell(() => new IosPlatform());
