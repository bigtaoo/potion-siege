// The screen a failed start shows (bootFail.ts): its words in the player's language, every language
// filled, and a card with a retry button in place of the raw error.
import { describe, expect, it } from 'vitest';
import { bootFailPlace, bootFailText, showBootFail } from './bootFail';
import { LANG_KEY } from './core/keys';
import { BOOT_FAIL } from './i18n/bootFail';
import { LOCALES } from './i18n';

/** A document just big enough for showBootFail: elements with their words, style and click. */
function fakeDoc() {
  type El = { tag: string; id: string; textContent: string; style: string; kids: El[]; click?: () => void };
  const make = (tag: string): El => ({ tag, id: '', textContent: '', style: '', kids: [] });
  const sdk = make('div');
  const body = { kids: [sdk] as El[], append: (...k: El[]) => void body.kids.push(...k) };
  const doc = {
    body,
    getElementById: (id: string) => {
      const at = body.kids.findIndex((k) => k.id === id);
      return at < 0 ? null : { remove: () => void body.kids.splice(at, 1) };
    },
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
  return { doc: doc as unknown as Document, body, sdk, words, find };
}

describe('the failed start', () => {
  it('speaks the language asked for, then the saved pick, then the browser’s, else English', () => {
    const at = (search: string, saved: string | null, languages: string[]) => bootFailText({ search, saved: () => saved, languages: () => languages });
    expect(at('?lang=ja', 'de', ['fr'])).toBe(BOOT_FAIL.ja);
    expect(at('', 'de', ['fr-FR'])).toBe(BOOT_FAIL.de);
    expect(at('', null, ['xx', 'zh-CN'])).toBe(BOOT_FAIL.zh);
    expect(at('', null, ['xx'])).toBe(BOOT_FAIL.en);
    const locked = bootFailText({
      search: '',
      saved: () => {
        throw new Error('denied');
      },
      languages: () => ['pt-BR'],
    });
    expect(locked).toBe(BOOT_FAIL.pt);
  });

  it('reads the pick from the platform’s store and its languages once there is a platform', () => {
    const store = new Map([[LANG_KEY, 'fr']]);
    const platform = { storage: { getItem: (k: string) => store.get(k) ?? null }, languages: () => ['tr'] } as never;
    const local = () => 'de';
    const browser = () => ['ru'];
    // a Yandex player who picked French on a German browser: the SDK's store has the pick
    expect(bootFailText(bootFailPlace('', platform, local, browser))).toBe(BOOT_FAIL.fr);
    store.clear();
    expect(bootFailText(bootFailPlace('', platform, () => null, browser))).toBe(BOOT_FAIL.tr);
    // no platform yet (its SDK never came up): the browser's own
    expect(bootFailText(bootFailPlace('', undefined, local, browser))).toBe(BOOT_FAIL.de);
    expect(bootFailText(bootFailPlace('', undefined, () => null, browser))).toBe(BOOT_FAIL.ru);
    // an SDK whose store and languages throw: the browser's storage, then its languages
    const broken = { storage: { getItem: () => { throw new Error('sdk down'); } }, languages: () => { throw new Error('sdk down'); } } as never;
    expect(bootFailText(bootFailPlace('', broken, local, browser))).toBe(BOOT_FAIL.de);
    // Playgama: no browser languages (rule 3.4.2), so English where Bridge has none
    expect(bootFailText(bootFailPlace('', undefined, () => null, () => []))).toBe(BOOT_FAIL.en);
  });

  it('has its words in every language', () => {
    expect(Object.keys(BOOT_FAIL).sort()).toEqual([...LOCALES].sort());
    for (const l of LOCALES) for (const v of Object.values(BOOT_FAIL[l])) expect(v.trim(), l).not.toBe('');
  });

  it('puts a card with a retry button over the page, leaving what is under it', () => {
    const { doc, body, sdk, words, find } = fakeDoc();
    let reloads = 0;
    showBootFail(doc, BOOT_FAIL.de, () => reloads++);
    expect(body.kids).toHaveLength(2);
    expect(body.kids[0]).toBe(sdk);
    const card = body.kids[1];
    expect(card.id).toBe('boot-fail');
    expect(card.style).toContain('z-index');
    expect(words(card)).toEqual([BOOT_FAIL.de.title, BOOT_FAIL.de.body, BOOT_FAIL.de.retry]);
    find(card, 'button')!.click!();
    expect(reloads).toBe(1);
    // a second failure replaces the card instead of stacking another
    showBootFail(doc, BOOT_FAIL.en, () => reloads++);
    expect(body.kids.map((k) => k.id)).toEqual(['', 'boot-fail']);
  });
});
