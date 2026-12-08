// The scenes of the visual regression test (scripts/visual.mjs): the five home tabs, a battle, the
// three-card skill pick and both result screens, in English, German (the longest words) and Thai
// (its own script and font), on a phone in portrait and a laptop in landscape (the field on its side).

/** The page sizes: CSS pixels at device pixel ratio 1. */
export const SIZES = {
  portrait: { width: 360, height: 640 },
  landscape: { width: 960, height: 540 },
};

const LOCALES = { en: 'en-US', de: 'de-DE', th: 'th-TH' };

const home = (tab) => ({ name: `home-${tab}`, kind: 'home', tab, expect: (s) => s.menu && s.tab === tab });
const KINDS = {
  potions: home('potions'),
  workshop: home('workshop'),
  battle: home('battle'),
  codex: home('codex'),
  shop: home('shop'),
  fight: { kind: 'battle', expect: (s) => !s.menu && !s.overlay && s.result === null },
  skills: { kind: 'skills', expect: (s) => !s.menu && s.overlay && s.result === null },
  win: { kind: 'win', expect: (s) => !s.menu && s.result === 'won' },
  loss: { kind: 'loss', expect: (s) => !s.menu && s.result === 'lost' },
};

const PICKS = [
  ['en', 'portrait', ['potions', 'workshop', 'battle', 'codex', 'shop', 'fight', 'skills', 'win', 'loss']],
  ['en', 'landscape', ['battle', 'fight', 'skills', 'win']],
  ['de', 'portrait', ['potions', 'shop', 'skills', 'win']],
  ['th', 'portrait', ['battle', 'codex']],
  ['th', 'landscape', ['workshop']],
];

/** Each scene: name (its baseline's file name), lang, size, kind, tab and what the page must say after. */
export const SCENES = PICKS.flatMap(([lang, size, kinds]) =>
  kinds.map((k) => {
    const { name = k, expect, ...scene } = KINDS[k];
    return { name: `${name}-${lang}-${size}`, lang, locale: LOCALES[lang], size, ...scene, expect };
  }),
);
