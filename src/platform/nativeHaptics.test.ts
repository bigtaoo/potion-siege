import { describe, expect, it, vi } from 'vitest';
import { ImpactStyle } from '@capacitor/haptics';
import { nativeHaptics } from './nativeHaptics';

// Platform.vibrate in the native shells: Capacitor's Haptics plugin, where the shell has it.

function cap(native: boolean, plugin: boolean) {
  return { isNativePlatform: () => native, isPluginAvailable: (name: string) => plugin && name === 'Haptics' };
}

describe('nativeHaptics', () => {
  it('is unset in a browser and in a shell built before the plugin', () => {
    const impact = vi.fn(async () => {});
    expect(nativeHaptics(cap(false, true), { impact })).toBeUndefined();
    expect(nativeHaptics(cap(true, false), { impact })).toBeUndefined();
  });

  it('taps lightly, or harder when strong', () => {
    const impact = vi.fn(async () => {});
    const vibrate = nativeHaptics(cap(true, true), { impact });
    vibrate?.(false);
    vibrate?.(true);
    expect(impact.mock.calls).toEqual([[{ style: ImpactStyle.Light }], [{ style: ImpactStyle.Medium }]]);
  });

  it('drops a failed buzz instead of throwing into the game', async () => {
    const rejected = nativeHaptics(cap(true, true), { impact: vi.fn(async () => Promise.reject(new Error('no vibrator'))) });
    expect(() => rejected?.(true)).not.toThrow();
    const thrown = nativeHaptics(cap(true, true), {
      impact: () => {
        throw new Error('bridge gone');
      },
    });
    expect(() => thrown?.(false)).not.toThrow();
    await Promise.resolve();
  });
});
