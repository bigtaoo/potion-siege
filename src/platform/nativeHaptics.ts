import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

// Haptics in the native shells (docs/ios.md, docs/android.md): Capacitor's Haptics plugin, the
// Taptic Engine on an iPhone (WKWebView has no navigator.vibrate) and the vibrator on Android.
// The game buzzes through Platform.vibrate (game/haptics.ts), and the settings show the
// vibration switch only where it is set. A shell built before the plugin answers
// isPluginAvailable with false, so a hot update into it keeps the switch away.

type Cap = Pick<typeof Capacitor, 'isNativePlatform' | 'isPluginAvailable'>;
type Impact = Pick<typeof Haptics, 'impact'>;

/** Platform.vibrate for a native shell with the plugin, else undefined: a light tap, a medium one
 *  when `strong`. A failed buzz is dropped, never thrown into the game. */
export function nativeHaptics(cap: Cap = Capacitor, haptics: Impact = Haptics): ((strong: boolean) => void) | undefined {
  if (!cap.isNativePlatform() || !cap.isPluginAvailable('Haptics')) return undefined;
  return (strong) => {
    try {
      void haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => undefined);
    } catch {
      // a buzz lost, never the game
    }
  };
}
