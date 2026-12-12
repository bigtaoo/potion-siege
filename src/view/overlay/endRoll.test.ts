import '../layout/measure';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Text } from 'pixi.js';
import { t } from '../../i18n';
import { englishPage } from '../../game/testWorld';
import { Overlay } from '../Overlay';
import { showEnd } from './endBoard';
import { ROLL } from '../reward/countRoll';
import { HOLD, OPEN } from './endShow';

beforeAll(englishPage);

describe('the result board’s crystals rolling up', () => {
  beforeEach(() => vi.stubGlobal('window', new EventTarget()));
  afterEach(() => vi.unstubAllGlobals());

  const extras = { onDouble: () => {}, doubled: false, dealt: [], onTip: null };
  const count = (o: Overlay) => o.getChildByLabel('earnedCount', true) as Text;

  function result(crystals: number) {
    const o = new Overlay();
    o.layout(1080, 1920);
    const cues: string[] = [];
    o.sound = (c) => cues.push(c);
    showEnd(o, true, 'stats', { crystals, firstClear: false, unlocked: [] }, () => {}, null, extras);
    return { o, cues };
  }

  it('counts from 0 as the board opens, with its sound, to the crystals earned', () => {
    const { o, cues } = result(240);
    expect(count(o).text).toBe(t('reward', { n: 0 }));
    o.tick(HOLD.won + OPEN + ROLL / 2);
    expect(cues).toContain('count');
    expect(count(o).text).not.toBe(t('reward', { n: 0 }));
    o.tick(ROLL);
    expect(count(o).text).toBe(t('reward', { n: 240 }));
  });

  it('a tap on the board’s shade lands the count and the stars at once', () => {
    const { o } = result(240);
    o.tick(0.1);
    o.children[0].emit('pointerdown', undefined as never);
    expect(count(o).text).toBe(t('reward', { n: 240 }));
  });

  it('after the ×2, rolls from what the board showed to the doubled amount', () => {
    const { o } = result(240);
    o.land();
    showEnd(o, true, 'stats', { crystals: 480, firstClear: false, unlocked: [] }, () => {}, null, { ...extras, onDouble: null, doubled: true });
    expect(count(o).text).toBe(t('reward', { n: 240 }));
    o.tick(ROLL + 0.3);
    expect(count(o).text).toBe(t('reward', { n: 480 }));
  });
});
