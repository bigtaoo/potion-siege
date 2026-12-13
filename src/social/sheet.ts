// The friends panel, the duel pickers and cards: plain HTML over the canvas, like the rating strip
// (view/feedback.ts). Typing a code, copying one, scrolling a list and laying out fifteen
// languages are the browser's job; a backdrop covers the canvas, so a tap under the sheet does
// not reach the game. It looks like the game's own boards (sheetStyle.ts): parchment in a walnut
// frame, the game's bold font, green for go.

import { inGameFont, SHEET_CSS } from './sheetStyle';

/** Text, or an element, to put in a sheet. */
export type Part = HTMLElement | string;

export class Sheet {
  readonly root: HTMLDivElement;
  readonly body: HTMLDivElement;
  private readonly title: HTMLElement;
  private closed = false;

  constructor(
    title: string,
    private readonly onClose: () => void = () => {},
    readonly doc: Document = document,
  ) {
    if (!doc.getElementById('ps-so-css')) {
      const style = doc.createElement('style');
      style.id = 'ps-so-css';
      style.textContent = SHEET_CSS;
      doc.head.appendChild(style);
    }
    this.root = doc.createElement('div');
    this.root.className = 'ps-so';
    inGameFont(this.root);
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    const box = doc.createElement('div');
    box.className = 'ps-so-box';
    const head = this.row('ps-so-head');
    this.title = this.el('div', 'ps-so-title', title);
    const x = this.button('✕', () => this.close(), 'ps-so-x');
    x.setAttribute('aria-label', 'close');
    head.append(this.title, x);
    this.body = doc.createElement('div');
    box.append(head, this.body);
    this.root.append(box);
    doc.body.appendChild(this.root);
  }

  get open(): boolean {
    return !this.closed;
  }

  /** Puts `parts` in the sheet in place of what it showed, under `title` if given. */
  show(parts: readonly Part[], title?: string): void {
    if (title !== undefined) this.title.textContent = title;
    this.body.replaceChildren(...parts);
  }

  el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
    const e = this.doc.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  row(cls = 'ps-so-row', ...parts: Part[]): HTMLDivElement {
    const r = this.el('div', cls);
    r.append(...parts);
    return r;
  }

  button(text: string, onTap: () => void, cls = ''): HTMLButtonElement {
    const b = this.el('button', cls, text);
    b.setAttribute('type', 'button');
    b.onclick = onTap;
    return b;
  }

  input(hint: string, max: number): HTMLInputElement {
    const i = this.el('input', 'ps-so-grow');
    i.placeholder = hint;
    i.maxLength = max;
    i.setAttribute('autocomplete', 'off');
    i.setAttribute('spellcheck', 'false');
    return i;
  }

  /** A short line at the top of the screen, gone after `ms` (`bad`: in red, something failed). */
  toast(text: string, bad = false, ms = 2200): void {
    const t = this.el('div', bad ? 'ps-so-toast ps-so-oops' : 'ps-so-toast', text);
    inGameFont(t);
    this.doc.body.appendChild(t);
    setTimeout(() => t.remove(), ms);
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.root.remove();
    this.onClose();
  }
}
