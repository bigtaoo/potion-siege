// The screen a failed start shows (bootFail.ts): its words in the player's language, every language
// filled, and a card with a retry button in place of the raw error.
import { describe, expect, it } from 'vitest';
import { bootFailText, showBootFail } from './bootFail';
import { BOOT_FAIL } from './i18n/bootFail';
import { LOCALES } from './i18n';

/** A document just big enough for showBootFail: elements with their words, style and click. */
function fakeDoc() {
  type El = { tag: string; id: string; textContent: string; style: string; kids: El[]; click?: () => void };
  const make = (tag: string): El => ({ tag, id: '', textContent: '', style: '', kids: [] });
  const body = { kids: [] as El[], replaceChildren: (...k: El[]) => void (body.kids = k) };
  const doc = {
    body,
    createElement: (tag: string) => {
      const e = make(tag);
      return Object.assign(e, {
        setAttribute: (_: string, v: string) => void (e.style = v),
        append: (...k: El[]) => void e.kids.push(...k),
        addEventListener: (_: string, fn: () => void) => void (e.click = fn),
      });
    },
  };
  const words = (e: El): string[] => [e.textContent, ...e.kids.flatMap(words)].filter(Boolean);
  const find = (e: El, tag: string): El | undefined => (e.tag === tag ? e : e.kids.map((k) => find(k, tag)).find(Boolean));
  return { doc: doc as unknown as Document, body, words, find };
}

describe('the failed start', () => {
  it('speaks the language asked for, then the saved pick, then the browser’s, else English', () => {
    const at = (search: string, saved: string | null, languages: string[]) => bootFailText({ search, saved: () => saved, languages });
    expect(at('?lang=ja', 'de', ['fr'])).toBe(BOOT_FAIL.ja);
    expect(at('', 'de', ['fr-FR'])).toBe(BOOT_FAIL.de);
    expect(at('', null, ['xx', 'zh-CN'])).toBe(BOOT_FAIL.zh);
    expect(at('', null, ['xx'])).toBe(BOOT_FAIL.en);
    const locked = bootFailText({
      search: '',
      saved: () => {
        throw new Error('denied');
      },
      languages: ['pt-BR'],
    });
    expect(locked).toBe(BOOT_FAIL.pt);
  });

  it('has its words in every language', () => {
    expect(Object.keys(BOOT_FAIL).sort()).toEqual([...LOCALES].sort());
    for (const l of LOCALES) for (const v of Object.values(BOOT_FAIL[l])) expect(v.trim(), l).not.toBe('');
  });

  it('puts a card with a retry button over the page', () => {
    const { doc, body, words, find } = fakeDoc();
    let reloads = 0;
    showBootFail(doc, BOOT_FAIL.de, () => reloads++);
    expect(body.kids).toHaveLength(1);
    expect(body.kids[0].id).toBe('boot-fail');
    expect(words(body.kids[0])).toEqual([BOOT_FAIL.de.title, BOOT_FAIL.de.body, BOOT_FAIL.de.retry]);
    find(body.kids[0], 'button')!.click!();
    expect(reloads).toBe(1);
  });
});
