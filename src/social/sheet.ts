// The friends panel, the duel pickers and cards: plain HTML over the canvas, like the rating strip
// (view/feedback.ts). Typing a code, copying one, scrolling a list and laying out fifteen
// languages are the browser's job; a backdrop covers the canvas, so a tap under the sheet does
// not reach the game. In the game's colours: deep blue panels, a gold rim, green for go.

const CSS = `
.ps-so{position:fixed;inset:0;z-index:11;display:flex;align-items:center;justify-content:center;
  background:rgba(4,10,20,.62);touch-action:manipulation;font:600 16px/1.35 system-ui,sans-serif;color:#fff}
.ps-so-box{width:min(460px,calc(100vw - 20px));max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;
  padding:14px 16px 16px;border-radius:18px;background:#0e1a2b;border:3px solid #ffcf3f;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.ps-so-head{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.ps-so-title{flex:1;font-size:21px;color:#ffcf3f}
.ps-so h3{margin:14px 0 6px;font-size:16px;color:#ffcf3f}
.ps-so p{margin:6px 0}
.ps-so .ps-so-soft{color:#a9b8cc;font-weight:500;font-size:14px}
.ps-so-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0}
.ps-so-card{background:#1b2f45;border-radius:12px;padding:8px 10px;margin:6px 0}
.ps-so-grow{flex:1;min-width:0}
.ps-so button{font:inherit;color:#fff;background:#2c4766;border:0;border-radius:10px;padding:8px 12px;cursor:pointer}
.ps-so button.ps-so-go{background:#2f9e5b}
.ps-so button.ps-so-warn{background:#8a3a3a}
.ps-so button.ps-so-x{background:none;font-size:22px;padding:2px 8px;opacity:.8}
.ps-so button:disabled{opacity:.45;cursor:default}
.ps-so input{box-sizing:border-box;border-radius:10px;border:1px solid #5a6b80;background:#1b2f45;color:#fff;
  font:600 18px/1.2 system-ui,sans-serif;padding:8px 10px;-webkit-user-select:text;user-select:text;min-width:0}
.ps-so .ps-so-code{font:700 26px/1.2 ui-monospace,Consolas,monospace;letter-spacing:2px;color:#ffcf3f;-webkit-user-select:all;user-select:all}
.ps-so .ps-so-tag{font-size:12px;background:#ffcf3f;color:#0e1a2b;border-radius:6px;padding:1px 6px}
.ps-so .ps-so-good{color:#7ee2a0}
.ps-so .ps-so-bad{color:#ff9a8a}
.ps-so-toast{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:12;background:#2f9e5b;color:#fff;
  border-radius:10px;padding:8px 14px;font:600 15px/1.3 system-ui,sans-serif}
.ps-so-toast.ps-so-oops{background:#8a3a3a}
.ps-so img{display:block;max-width:100%;max-height:calc(100vh - 140px);margin:0 auto;border-radius:10px}
`;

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
      style.textContent = CSS;
      doc.head.appendChild(style);
    }
    this.root = doc.createElement('div');
    this.root.className = 'ps-so';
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
