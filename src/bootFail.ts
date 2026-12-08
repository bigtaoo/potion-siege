// What a start that failed shows, in place of the raw error: a card in the player's language (the
// saved pick, else the browser's) that says so and a button that loads the page again. Plain DOM,
// as Pixi may be what failed. The raw error still goes where it went (each entry's catch).

import { LANG_KEY } from './core/keys';
import { BOOT_FAIL, type BootFailText } from './i18n/bootFail';
import { detectLocale } from './i18n';

/** Where the words come from: ?lang=, the saved pick, the browser's languages. */
export interface BootFailPlace {
  search: string;
  saved: () => string | null;
  languages: readonly string[];
}

/** The failure's words in the first of the place's languages the game has. */
export function bootFailText(at: BootFailPlace): BootFailText {
  let saved: string | null = null;
  try {
    saved = at.saved();
  } catch {
    // storage that throws (a locked-down frame) leaves the browser's languages
  }
  return BOOT_FAIL[detectLocale([new URLSearchParams(at.search).get('lang'), saved, ...at.languages])];
}

const STYLE = {
  page: 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#24140a;padding:24px;box-sizing:border-box;',
  card: 'max-width:560px;width:100%;background:#f3e2bd;border:4px solid #24140a;border-radius:28px;padding:32px 28px;text-align:center;'
    + 'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#4a2c16;box-shadow:0 8px 0 rgba(0,0,0,.35);',
  title: 'margin:0 0 14px;font-size:26px;font-weight:900;line-height:1.25;',
  body: 'margin:0 0 26px;font-size:18px;line-height:1.45;',
  button: 'font:inherit;font-size:22px;font-weight:900;color:#fff;background:#3c9a4a;border:4px solid #24140a;border-radius:999px;'
    + 'padding:14px 40px;cursor:pointer;min-width:200px;',
};

/** Puts the failure card over the whole page, in place of whatever was there. */
export function showBootFail(doc: Document, text: BootFailText, reload: () => void): void {
  const el = (tag: string, style: string, words = '') => {
    const e = doc.createElement(tag);
    e.setAttribute('style', style);
    e.textContent = words;
    return e;
  };
  const page = el('div', STYLE.page);
  page.id = 'boot-fail';
  const card = el('div', STYLE.card);
  const button = el('button', STYLE.button, text.retry);
  button.addEventListener('click', reload);
  card.append(el('h1', STYLE.title, text.title), el('p', STYLE.body, text.body), button);
  page.append(card);
  doc.body.replaceChildren(page);
}

/** The entries' catch: the card in the player's language, the retry a fresh load. */
export function bootFailed(): void {
  showBootFail(document, bootFailText({ search: location.search, saved: () => localStorage.getItem(LANG_KEY), languages: navigator.languages ?? [] }), () =>
    location.reload(),
  );
}
