import { describe, expect, it, vi } from 'vitest';
import { NET_NOTE } from '../i18n/netNote';
import { LOCALES } from '../i18n';
import { installNetNote, NetNote, NOTE_MS, type NotePage } from './netNote';

class FakeEl {
  attrs = new Map<string, string>();
  textContent = '';
  removed = false;
  click: (() => void) | null = null;
  setAttribute(k: string, v: string) {
    this.attrs.set(k, v);
  }
  addEventListener(type: string, fn: () => void) {
    if (type === 'click') this.click = fn;
  }
  remove() {
    this.removed = true;
  }
}

function page(online = true) {
  const els: FakeEl[] = [];
  const timers: (() => void)[] = [];
  let now = 0;
  const reload = vi.fn();
  const p: NotePage = {
    doc: {
      createElement: () => {
        const el = new FakeEl();
        els.push(el);
        return el as unknown as HTMLElement;
      },
      body: { append: () => {} } as unknown as HTMLElement,
    } as NotePage['doc'],
    online: () => online,
    reload,
    now: () => now,
    later: (fn) => timers.push(fn),
  };
  return { p, els, timers, reload, at: (t: number) => (now = t) };
}

describe('the failure note', () => {
  it('says the line is poor, once in a few seconds, and goes away', () => {
    const f = page();
    const note = new NetNote(f.p);
    expect(note.show()).toBe(true);
    expect(f.els[0]!.textContent).toBe(NET_NOTE.en.slow);
    expect(f.els[0]!.attrs.get('role')).toBe('status');
    expect(f.els[0]!.click).toBeNull();
    f.at(NOTE_MS - 1);
    expect(note.show()).toBe(false);
    f.timers[0]!();
    expect(f.els[0]!.removed).toBe(true);
    expect(note.el).toBeNull();
    f.at(NOTE_MS);
    expect(note.show()).toBe(true);
    expect(f.els).toHaveLength(2);
  });

  it('after a missing chunk while online, says the game was updated and reloads on a tap', () => {
    const f = page();
    const note = new NetNote(f.p);
    note.stale();
    note.show();
    expect(f.els[0]!.textContent).toBe(NET_NOTE.en.fresh);
    f.els[0]!.click!();
    expect(f.reload).toHaveBeenCalledTimes(1);
  });

  it('offline, a missing chunk is the line, not an update', () => {
    const f = page(false);
    const note = new NetNote(f.p);
    note.stale();
    note.show();
    expect(f.els[0]!.textContent).toBe(NET_NOTE.en.slow);
  });

  it('without a page shows nothing', () => {
    const note = new NetNote({ ...page().p, doc: undefined });
    expect(note.show()).toBe(false);
  });

  it('is hooked to the failed taps', () => {
    const f = page();
    let fire: (() => void) | null = null;
    const note = installNetNote((fn) => (fire = fn), new NetNote(f.p));
    fire!();
    expect(note.el).not.toBeNull();
  });

  it('has both lines in every language', () => {
    for (const l of LOCALES) {
      expect(NET_NOTE[l].slow.length).toBeGreaterThan(5);
      expect(NET_NOTE[l].fresh.length).toBeGreaterThan(5);
    }
  });
});

describe('the note on the real page', () => {
  it('reads the browser’s own document, online flag, clock, timer and reload, and hears Vite’s missing chunks', async () => {
    const heard = new Map<string, () => void>();
    const reload = vi.fn();
    const el = new FakeEl();
    vi.stubGlobal('document', { createElement: () => el, body: { append: () => {} } });
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('location', { reload });
    vi.stubGlobal('addEventListener', (type: string, fn: () => void) => heard.set(type, fn));
    vi.useFakeTimers();
    try {
      vi.resetModules();
      const real = await import('./netNote');
      let tap = () => {};
      const note = real.installNetNote((fn) => (tap = fn));
      heard.get('vite:preloadError')!();
      tap();
      expect(note.el).toBe(el);
      el.click!();
      expect(reload).toHaveBeenCalled();
      vi.advanceTimersByTime(real.NOTE_MS);
      expect(note.el).toBeNull();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });
});
