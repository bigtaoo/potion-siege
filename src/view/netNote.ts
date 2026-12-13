// The note a tap whose chunk did not load shows (core/lazyChunk.ts onChunkFail): a strip at the top
// of the page for a few seconds, in plain DOM over the canvas. Once Vite has said a chunk was
// missing while the browser is online (`vite:preloadError`: a new release took the old chunks
// away), the note says the game was updated and a tap on it loads the page again.

import { getLocale } from '../i18n';
import { NET_NOTE } from '../i18n/netNote';

/** How long the note stays (ms), and how soon the next failure may show it again. */
export const NOTE_MS = 4000;

const STYLE =
  'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483646;max-width:min(92vw,560px);'
  + 'background:#24140a;color:#f3e2bd;border:3px solid #f3e2bd;border-radius:18px;padding:10px 18px;text-align:center;'
  + 'font:700 17px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.35);';

/** What the note needs of the page; the tests pass their own. */
export interface NotePage {
  doc: Pick<Document, 'createElement' | 'body'> | undefined;
  online: () => boolean;
  reload: () => void;
  now: () => number;
  later: (fn: () => void, ms: number) => unknown;
}

const PAGE: NotePage = {
  doc: globalThis.document,
  online: () => globalThis.navigator?.onLine !== false,
  reload: () => globalThis.location?.reload(),
  now: () => Date.now(),
  later: (fn, ms) => setTimeout(fn, ms),
};

/** The failure note: `show()` from a failed tap, `stale()` from `vite:preloadError`. */
export class NetNote {
  private shownAt = -Infinity;
  private updated = false;
  /** The strip on the page now, if any. */
  el: HTMLElement | null = null;

  constructor(private readonly page: NotePage = PAGE) {}

  /** A chunk was missing: online, a new version is out. */
  stale(): void {
    if (this.page.online()) this.updated = true;
  }

  /** Shows the note, unless one showed in the last few seconds; true if it did. */
  show(): boolean {
    const now = this.page.now();
    const doc = this.page.doc;
    if (!doc?.body || now - this.shownAt < NOTE_MS) return false;
    this.shownAt = now;
    const words = NET_NOTE[getLocale()];
    const fresh = this.updated && this.page.online();
    const el = doc.createElement('div');
    el.setAttribute('style', STYLE + (fresh ? 'cursor:pointer;' : 'pointer-events:none;'));
    el.setAttribute('role', 'status');
    el.textContent = fresh ? words.fresh : words.slow;
    if (fresh) el.addEventListener('click', () => this.page.reload());
    this.el?.remove();
    doc.body.append(el);
    this.el = el;
    this.page.later(() => {
      el.remove();
      if (this.el === el) this.el = null;
    }, NOTE_MS);
    return true;
  }
}

/** Hooks the note to the page: failed taps show it, Vite's missing chunks mark it stale. */
export function installNetNote(on: (fn: () => void) => void, note = new NetNote()): NetNote {
  on(() => note.show());
  globalThis.addEventListener?.('vite:preloadError', () => note.stale());
  return note;
}
