// The Yandex build's page (vite.yandex.config.js): index.html loads src/main.yandex.ts and, right
// ahead of it, Yandex's SDK from /sdk.js, the relative path Yandex serves next to an uploaded
// archive (an absolute link to Yandex's own servers is against its rules). On a developer's machine
// /sdk.js is the dev proxy's (`npx @yandex-games/sdk-dev-proxy`), or DEV_SDK_STUB from Vite itself,
// which leaves YaGames undefined so the game runs as plain web.

export const SDK_TAG = '<script src="/sdk.js"></script>';
export const DEFAULT_ENTRY = '/src/main.ts';
export const YANDEX_ENTRY = '/src/main.yandex.ts';

/** What Vite's dev server answers for /sdk.js without the dev proxy in front of it. */
export const DEV_SDK_STUB = "console.info('[potion-siege] no Yandex SDK here: run npx @yandex-games/sdk-dev-proxy for its mocks');\n";

/** index.html with the Yandex entry and the SDK tag; unchanged when it has both already. */
export function rewriteYandexHtml(html) {
  let out = html;
  if (out.includes(DEFAULT_ENTRY)) out = out.replace(DEFAULT_ENTRY, YANDEX_ENTRY);
  if (!out.includes(SDK_TAG)) out = out.replace('<script type="module"', `${SDK_TAG}\n    <script type="module"`);
  return out;
}

/** True when `html` loads the SDK ahead of the Yandex entry. */
export function isYandexHtml(html) {
  const sdk = html.indexOf(SDK_TAG);
  const entry = html.indexOf(YANDEX_ENTRY);
  return sdk >= 0 && entry > sdk;
}
