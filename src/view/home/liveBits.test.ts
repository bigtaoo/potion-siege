// The events' pill and the pass's medal on the home screen (liveBits.ts, topBar.ts, battleTab.ts):
// each tap opens its panel, a red dot when something waits, and the pass takes the welcome gifts' medal
// (they move into the tasks panel), so the bar never holds more than five.
import '../layout/measure';
import { Container, Graphics, Text } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { newMeta } from '../../sim/meta';
import { P } from '../kit';
import { fillColors } from '../kit/kitTestBits';
import { battleTab } from './battleTab';
import { livePill, passRing } from './liveBits';
import { welcomeOn } from '../../sim/welcome';
import { tasksPanel } from './tasksPanel';
import { barEnd, topBar } from './topBar';
import type { HomeActions } from './types';

const FIT = { scale: 1, w: 1080, h: 2280, wide: false };
const acts = () => ({ live: vi.fn(), panel: vi.fn() }) as unknown as HomeActions & { live: ReturnType<typeof vi.fn> };
const dots = (c: Container): number => c.children.filter((x) => x instanceof Graphics && fillColors(x).includes(P.red)).length;
const find = (root: Container, label: string): Container => root.getChildByLabel(label, true) as Container;

describe("an event's pill", () => {
  it('names the event, fits its room, opens the events on a tap and dots a paid run left', () => {
    const root = new Container();
    const act = acts();
    const c = livePill(root, { text: 'Gear Fair · 3d 4h left', dot: true }, act, 540, 900, 400);
    expect(c.label).toBe('livePill');
    expect((find(c, 'livePillText') as Text).text).toBe('★ Gear Fair · 3d 4h left');
    expect(c.width).toBeLessThanOrEqual(400 + 20);
    expect(dots(c)).toBe(1);
    c.emit('pointertap', {} as never);
    expect(act.live).toHaveBeenCalledWith('events');
    expect(dots(livePill(root, { text: 'x', dot: false }, act, 0, 0, 400))).toBe(0);
  });

  it("rings the pass's level", () => {
    const ring = passRing(17);
    expect(ring.children.some((x) => x instanceof Text && x.text === '17')).toBe(true);
  });
});

describe("the pass's medal in the top bar", () => {
  const welcome = { welcome: true, login: false, tasks: false };

  it('sits after the tasks and opens the pass', () => {
    const root = new Container();
    const act = acts();
    topBar(root, newMeta(), act, 0, 1080, false, welcome, true, { name: 'Season Pass', level: 3, dot: true });
    const medal = find(root, 'top_pass');
    expect(medal.x).toBeGreaterThan(find(root, 'top_tasks').x);
    medal.emit('pointertap', {} as never);
    expect(act.live).toHaveBeenCalledWith('pass');
    expect(find(root, 'top_pass')).toBeTruthy();
  });

  it("takes the welcome gifts' medal, their dot riding on the tasks', so five medals still clear the crystals", () => {
    const m = newMeta();
    expect(welcomeOn(m)).toBe(true);
    expect(barEnd(m, false, true)).toBe(90 + 4 * 156 + 76);
    expect(barEnd(m, false, true, true)).toBe(barEnd(m, false, true));
    const root = new Container();
    topBar(root, m, acts(), 0, 1080, false, welcome, true, { name: 'Season Pass', level: 1, dot: false });
    expect(find(root, 'top_welcome')).toBeNull();
    expect(dots(find(root, 'top_tasks'))).toBe(1);
    expect(find(root, 'top_settings').x).toBe(90 + 4 * 156);
    const none = new Container();
    topBar(none, m, acts(), 0, 1080, false, welcome);
    expect(find(none, 'top_pass')).toBeNull();
    expect(find(none, 'top_welcome')).toBeTruthy();
    expect(dots(find(none, 'top_tasks'))).toBe(0);
  });
});

describe('the welcome gifts in the tasks panel', () => {
  it('get a row under the bonus that opens them, dotted when one is ready', () => {
    const act = acts();
    const p = tasksPanel(newMeta(), act, FIT, { dot: true });
    const b = find(p, 'tasks_welcome');
    expect(b).toBeTruthy();
    expect(dots(b)).toBe(1);
    b.emit('pointertap', { stopPropagation: () => undefined } as never);
    expect(act.panel).toHaveBeenCalledWith('welcome');
    expect(find(tasksPanel(newMeta(), act, FIT), 'tasks_welcome')).toBeNull();
  });
});

describe("the event's pill on the battle tab", () => {
  it('stands over the goal and the fight button, the commander shorter for it', () => {
    const m = newMeta();
    m.cleared = 12;
    m.stage = 13;
    m.runs = 14;
    const root = new Container();
    battleTab(root, m, acts(), { x: 0, y: 150, w: 1080, h: 1770, wide: false }, '2027-01-12', false, undefined, 0, false, { text: 'Gear Fair', dot: false });
    const pill = find(root, 'livePill');
    const fight = root.children.filter((c) => c.y > pill.y);
    expect(pill.x).toBe(540);
    expect(fight.length).toBeGreaterThan(0);
  });
});
