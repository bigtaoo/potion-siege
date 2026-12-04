import indexHtml from '../../../index.html?raw';
import { describe, expect, it } from 'vitest';
import { isYandexHtml, rewriteYandexHtml, SDK_TAG, YANDEX_ENTRY } from '../../../scripts/yandexHtml.mjs';

describe('rewriteYandexHtml', () => {
  it("loads Yandex's SDK from /sdk.js ahead of the Yandex entry", () => {
    const html = indexHtml;
    expect(isYandexHtml(html)).toBe(false);
    const out = rewriteYandexHtml(html);
    expect(isYandexHtml(out)).toBe(true);
    expect(out).toContain(`<script type="module" src="${YANDEX_ENTRY}">`);
    expect(out).not.toContain('/src/main.ts');
    // once is enough
    expect(rewriteYandexHtml(out)).toBe(out);
    expect(out.split(SDK_TAG).length).toBe(2);
  });
});
