import '../layout/measure';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Text } from 'pixi.js';
import { t } from '../../i18n';
import { NET_NOTE } from '../../i18n/netNote';
import { BOOT_FAIL } from '../../i18n/bootFail';
import { englishPage } from '../../game/testWorld';
import { PillButton } from '../kit/buttons';
import { Overlay } from '../Overlay';
import { bareEnd } from './bareEnd';

beforeAll(englishPage);

const texts = (o: Overlay) => {
  const out: string[] = [];
  const walk = (c: { children?: unknown[] }) => {
    if (c instanceof Text) out.push(c.text.replace(/\n/g, ' '));
    for (const k of (c.children ?? []) as { children?: unknown[] }[]) walk(k);
  };
  walk(o);
  return out;
};

describe('the bare result board', () => {
  it('says the rest did not load, with a retry and a way on', () => {
    const o = new Overlay();
    o.layout(1080, 1920);
    const retry = vi.fn();
    const go = vi.fn();
    bareEnd(o, retry, go);
    expect(o.visible).toBe(true);
    const words = texts(o);
    expect(words).toContain(NET_NOTE.en.slow);
    expect(words).toContain(BOOT_FAIL.en.retry);
    expect(words).toContain(t('continue'));
    const buttons: PillButton[] = [];
    const find = (c: { children?: unknown[] }) => {
      if (c instanceof PillButton) buttons.push(c);
      else for (const k of (c.children ?? []) as { children?: unknown[] }[]) find(k);
    };
    find(o);
    expect(buttons).toHaveLength(2);
    buttons[0]!.emit('pointertap', { stopPropagation: () => {} } as never);
    expect(retry).toHaveBeenCalledTimes(1);
    buttons[1]!.emit('pointertap', { stopPropagation: () => {} } as never);
    expect(go).toHaveBeenCalledTimes(1);
  });

  it('is built again on a resize', () => {
    const o = new Overlay();
    o.layout(1080, 1920);
    bareEnd(o, () => {}, () => {});
    o.layout(1920, 1080);
    expect(texts(o)).toContain(NET_NOTE.en.slow);
  });
});
