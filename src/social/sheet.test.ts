import { afterEach, describe, expect, it, vi } from 'vitest';
import { FakeDoc, type FakeEl } from '../view/feedbackDom';
import { Sheet } from './sheet';
import { shareOut, type ShareEnv } from './shareOut';
import { useSocialText } from './text';
import { social as en } from './lang/en';

const el = (x: unknown): FakeEl => x as FakeEl;
const buttons = (doc: FakeDoc): FakeEl[] => doc.body.all().filter((e) => e.tagName === 'button');
const tap = (doc: FakeDoc, text: string): void => {
  const b = buttons(doc).find((e) => e.textContent === text);
  if (!b) throw new Error(`no button ${text}: ${buttons(doc).map((e) => e.textContent).join(', ')}`);
  b.onclick?.();
};

afterEach(() => {
  vi.useRealTimers();
  useSocialText(en);
});

describe('the social sheet', () => {
  it('draws a dialog with its style once, and closes once', () => {
    const doc = new FakeDoc();
    const closed = vi.fn();
    const s = new Sheet('Friends', closed, doc.asDocument());
    new Sheet('Again', () => {}, doc.asDocument());
    expect(doc.head.children).toHaveLength(1);
    expect(el(s.root).getAttribute('role')).toBe('dialog');
    s.show([s.el('p', 'ps-so-soft', 'hello'), 'plain'], 'Renamed');
    expect(el(s.root).text()).toContain('Renamed');
    expect(el(s.body).text()).toBe('helloplain');
    tap(doc, '✕');
    expect(closed).toHaveBeenCalledTimes(1);
    expect(s.open).toBe(false);
    expect(doc.body.children).toHaveLength(1);
    s.close();
    expect(closed).toHaveBeenCalledTimes(1);
  });
  it('makes inputs that send nothing to spell checkers', () => {
    const s = new Sheet('x', () => {}, new FakeDoc().asDocument());
    const i = el(s.input('code', 20));
    expect([i.placeholder, i.maxLength, i.getAttribute('spellcheck')]).toEqual(['code', 20, 'false']);
  });
  it('shows a toast for a while, red when something failed', () => {
    vi.useFakeTimers();
    const doc = new FakeDoc();
    const s = new Sheet('x', () => {}, doc.asDocument());
    s.toast('ok');
    s.toast('no', true);
    expect(doc.body.all().filter((e) => e.classList.contains('ps-so-toast')).map((e) => e.className)).toEqual(['ps-so-toast', 'ps-so-toast ps-so-oops']);
    vi.advanceTimersByTime(2300);
    expect(doc.body.find('ps-so-toast')).toBeUndefined();
  });
});

function env(doc: FakeDoc, nav: ShareEnv['nav'], file = true) {
  const revoked: string[] = [];
  const e: ShareEnv = {
    nav,
    doc: doc.asDocument(),
    url: { createObjectURL: () => 'blob:1', revokeObjectURL: (u) => void revoked.push(u) },
    file: (png, name) => (file ? ({ name, png } as unknown as File) : null),
  };
  return { e, revoked };
}

describe('sharing the picture', () => {
  const png = {} as Blob;
  it('uses the system share sheet with the file where it can', async () => {
    const share = vi.fn(() => Promise.resolve());
    const doc = new FakeDoc();
    expect(await shareOut(png, 'a.png', 'Wave 9', false, env(doc, { canShare: () => true, share }).e)).toBe('shared');
    expect(share).toHaveBeenCalledWith({ files: [{ name: 'a.png', png }], text: 'Wave 9' });
    expect(doc.body.children).toHaveLength(0);
  });
  it('takes a closed share sheet as an answer', async () => {
    const share = () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' }));
    expect(await shareOut(png, 'a.png', 't', false, env(new FakeDoc(), { canShare: () => true, share }).e)).toBe('cancelled');
  });
  it('shows the picture to hold when sharing files is out or refused', async () => {
    const no = { canShare: () => true, share: () => Promise.reject(new Error('policy')) };
    for (const nav of [null, { canShare: () => false, share: () => Promise.resolve() }, no]) {
      const doc = new FakeDoc();
      const { e, revoked } = env(doc, nav);
      expect(await shareOut(png, 'a.png', 'Wave 9', false, e)).toBe('shown');
      const img = doc.body.all().find((x) => x.tagName === 'img');
      expect(img?.getAttribute('src')).toBe('blob:1');
      expect(doc.body.text()).toContain(en.hold);
      expect(doc.body.all().some((x) => x.tagName === 'a')).toBe(false);
      tap(doc, '✕');
      expect(revoked).toEqual(['blob:1']);
    }
  });
  it('offers a download on a computer, and copes without File', async () => {
    const doc = new FakeDoc();
    expect(await shareOut(png, 'a.png', 't', true, env(doc, { canShare: () => true, share: () => Promise.resolve() }, false).e)).toBe('shown');
    const a = doc.body.all().find((x) => x.tagName === 'a');
    expect([a?.getAttribute('href'), a?.getAttribute('download')]).toEqual(['blob:1', 'a.png']);
  });
});
