import { afterEach, describe, expect, it } from 'vitest';
import type { LiveSave } from '../sim/live/liveSave';
import { buyPaid, FREE, PAID, XP_PER_LEVEL, type PassReward, type PassSave } from '../sim/live/pass';
import { seasonStart } from '../sim/live/season';
import { Sheet } from '../social/sheet';
import { FakeDoc, type FakeEl } from '../view/feedbackDom';
import type { LiveHost } from './flow';
import { live as en } from './lang/en';
import { openPassPanel, rewardName } from './passPanel';
import { useLiveText } from './text';

const DAY = 86_400_000;
afterEach(() => useLiveText(en));

/** A host three levels in, with the paid track sold at `price` (or not sold when undefined). */
function host(price?: string) {
  const out = { live: undefined as LiveSave | undefined, grants: [] as PassReward[], bought: 0, days: 0 };
  const h: LiveHost = {
    live: () => out.live,
    setLive: (l) => {
      out.live = JSON.parse(JSON.stringify(l)) as LiveSave;
    },
    device: () => seasonStart(2) + DAY,
    perf: () => 0,
    clock: () => undefined,
    table: () => ({ events: [], fresh: true }),
    cleared: () => 10,
    counters: () => ({ dailyAllDone: out.days }),
    passOn: () => true,
    grant: (r) => out.grants.push(r),
    track: () => {},
    ...(price === undefined
      ? {}
      : {
          passPrice: () => Promise.resolve(price),
          buyPass: () => {
            out.bought++;
            const pass = out.live?.pass as PassSave;
            out.live = { ...(out.live as LiveSave), pass: buyPaid(pass, 3)!.pass };
            return Promise.resolve('Alchemist track unlocked!');
          },
        }),
  };
  return { h, out };
}

const buttons = (doc: FakeDoc): (FakeEl & { disabled?: boolean })[] => doc.body.all().filter((e) => e.tagName === 'button');
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('the pass panel with a paid track', () => {
  it('shows no paid row where the host does not sell it', () => {
    const { h } = host();
    const doc = new FakeDoc();
    openPassPanel(h, new Sheet('', () => {}, doc.asDocument()));
    expect(doc.body.text()).not.toContain('Alchemist track');
    expect(doc.body.text()).not.toContain('🔒');
  });

  it('asks the price, then buys, then claims both tracks at once', async () => {
    const { h, out } = host('$2.99');
    const doc = new FakeDoc();
    openPassPanel(h, new Sheet('', () => {}, doc.asDocument())).sheet.close();
    out.days = Math.ceil((2 * XP_PER_LEVEL) / 25);
    const panel = openPassPanel(h, new Sheet('', () => {}, doc.asDocument()));
    const first = buttons(doc).find((b) => b.textContent?.startsWith('Unlock'));
    expect(first?.textContent).toBe('Unlock …');
    expect(first?.disabled).toBe(true);
    await tick();
    const unlock = buttons(doc).find((b) => b.textContent === 'Unlock $2.99');
    expect(unlock?.disabled).toBe(false);
    expect(doc.body.text()).toContain('180 crystals every level, 100 shards every 5 levels');
    expect(doc.body.text()).toContain(`🔒 ${rewardName(PAID[0])}`);
    unlock?.onclick?.();
    await tick();
    await tick();
    expect(out.bought).toBe(1);
    expect(panel.sheet.open).toBe(true);
    expect(doc.body.text()).toContain('✓ Alchemist track unlocked');
    expect(doc.body.text()).not.toContain('🔒');
    buttons(doc)
      .find((b) => b.textContent === 'Claim all')
      ?.onclick?.();
    expect(out.grants).toEqual([FREE[0], FREE[1], FREE[2]]);
  });

  it('names the badge frame', () => {
    expect(rewardName(PAID[29])).toContain('Badge frame');
  });
});
