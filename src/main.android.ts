import { AndroidPlatform } from './platform/android/AndroidPlatform';
import { runShell } from './shellMain';

// Android entry (vite.android.config.js swaps it in): the build the Capacitor shell packages
// (docs/android.md), started the way the iOS app is.
runShell(() => new AndroidPlatform());
