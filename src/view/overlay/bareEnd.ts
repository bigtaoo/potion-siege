// The result board a battle gets when the result chunk did not load (game/resultLoad.ts): the
// battle is booked all the same, so the board says the rest did not load and offers to try again
// or go on. In the main chunk, with words that need no chunk either.

import { getLocale, t } from '../../i18n';
import { BOOT_FAIL } from '../../i18n/bootFail';
import { NET_NOTE } from '../../i18n/netNote';
import { PillButton } from '../kit/buttons';
import { lightPanel } from '../kit/panels';
import { inkWrapped } from '../kit/text';
import type { Overlay } from '../Overlay';

const W = 820;
const H = 560;

/** Puts the bare board up: `retry` tries the chunk again, `onContinue` goes on (home). */
export function bareEnd(o: Overlay, retry: () => void, onContinue: () => void): void {
  o.open(0.72, () => bareEnd(o, retry, onContinue));
  const box = o.box(W + 60, H + 60);
  box.addChild(lightPanel(W, H));
  const note = inkWrapped(NET_NOTE[getLocale()].slow, 40, W - 120, { align: 'center' });
  note.anchor.set(0.5, 0);
  note.y = -H / 2 + 60;
  const again = new PillButton(BOOT_FAIL[getLocale()].retry, 480, 130, 'brass', retry, 48);
  again.y = 40;
  const go = new PillButton(t('continue'), 560, 150, 'green', onContinue, 58);
  go.y = H / 2 - 110;
  box.addChild(note, again, go);
}
