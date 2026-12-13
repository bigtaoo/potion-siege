// The kill switches (killSwitch.ts): on by default, off by the remote table's flag or by the
// build's PS_OFF list, and each on its own.
import { afterEach, describe, expect, it } from 'vitest';
import { isOn } from './killSwitch';
import { applyRemote } from './remote';

afterEach(() => void applyRemote(null));

describe('kill switches', () => {
  it('are all on with no table and nothing off in the build', () => {
    for (const s of ['events', 'iap', 'social'] as const) expect(isOn(s)).toBe(true);
  });

  it('turn off one at a time from the remote table', () => {
    applyRemote({ id: 'off', set: { 'flags.iap': false } });
    expect([isOn('events'), isOn('iap'), isOn('social')]).toEqual([true, false, true]);
  });

  it('stay off when the build has them off, whatever the table says', () => {
    applyRemote({ id: 'on', set: { 'flags.social': true } });
    expect(isOn('social', 'events,social')).toBe(false);
    expect(isOn('events', 'events,social')).toBe(false);
    expect(isOn('iap', 'events,social')).toBe(true);
    expect(isOn('iap', '')).toBe(true);
  });
});
