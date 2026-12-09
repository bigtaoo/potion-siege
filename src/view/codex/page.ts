// The codex page shown, kept while the tab is rebuilt. Apart from the codex's views so the home
// guide (main chunk) can turn the page without bringing the codex into the main chunk.

export const CODEX_PAGES = ['potions', 'enemies', 'reactions', 'feats'] as const;
export type CodexPage = (typeof CODEX_PAGES)[number];

let page: CodexPage = 'potions';

/** Turns the codex to `p` for its next build (the layout test walks every page). */
export function setCodexPage(p: CodexPage): void {
  page = p;
}

export function codexPage(): CodexPage {
  return page;
}
