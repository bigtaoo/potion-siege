// The codex tab, in four pages tabs at the top turn between, one board each. The potions: each
// with its four star forms (the ones not in the game yet greyed out and locked) under one row of
// stars. The clockwork army: a card per enemy with its art, what it is in a word and the one
// element it fears and the one it shrugs off most; a tap opens its panel with the numbers and
// the whole damage table. The potion reactions, each with its pair (reactions.ts). And the
// achievements: each track's next tier, how far along it is and
// its claim button, the ones to claim on top.

import { Container, Graphics } from 'pixi.js';
import { t } from '../../i18n';
import { achievementsClaimable, type TrackId } from '../../sim/achievements';
import type { MetaSave } from '../../sim/meta';
import type { EnemyKind } from '../../sim/types';
import { fit, ink, LIGHT, P, redDot, tappable } from '../kit';
import { label } from '../ui';
import { featsBoard, scrollFeats } from './achievements';
import type { CodexArea } from './common';
import { enemiesPage } from './enemies';
import { potionsPage, scrollForms } from './potions';
import { CODEX_PAGES, codexPage, setCodexPage } from './page';
import { reactionsPage } from './reactions';

export type { CodexArea } from './common';
export { isEnemy } from './enemies';
export { enemyPanel } from './enemyDetail';
export { scrollFeats } from './achievements';
export { scrollForms } from './potions';

export { CODEX_PAGES, setCodexPage, type CodexPage } from './page';

/** `claim`: the next tier of an achievement track (null: every tier reached), from the button
 *  tapped; `open`: an enemy's panel, from its card. */
export function buildCodex(m: MetaSave, a: CodexArea, claim: (id: TrackId | null, at: Container) => void, open: (kind: EnemyKind) => void): Container {
  const root = new Container();
  const page = new Container();
  const bar = new Container();
  root.addChild(page, bar);
  // portrait, and a wide page whose top bar leaves too little room: the board moves down to
  // make room for the tabs; else they sit in the top bar's row, between its medals and the
  // crystals
  const inBar = barTabWidth(a) >= MIN_BAR_TAB;
  const top = inBar ? a.y + 50 : a.y + 136;
  const show = (): void => {
    for (const c of [...page.removeChildren(), ...bar.removeChildren()]) c.destroy({ children: true });
    if (codexPage() === 'potions') potionsPage(page, m, a, top);
    else if (codexPage() === 'enemies') enemiesPage(page, m, a, top, open);
    else if (codexPage() === 'reactions') reactionsPage(page, m, a, top);
    else featsBoard(page, m, a, top, claim);
    // rebuilt after the tap, which is still running on the tab about to go
    bar.addChild(pageTabs(m, a, inBar, () => queueMicrotask(show)));
  };
  show();
  return root;
}

/** The narrowest a page tab gets in the top bar's row before the tabs take a row of their own. */
const MIN_BAR_TAB = 200;
/** The crystals' room at the top bar's right end, for a seven-digit count. */
const PURSE = 400;

/** How wide each page tab can be in the top bar's row (0 on a portrait page). */
function barTabWidth(a: CodexArea): number {
  if (!a.wide) return 0;
  return Math.min(250, (a.x + a.w - PURSE - (a.bar ?? a.x + 450) - 16 - 40) / CODEX_PAGES.length);
}

/** The page tabs, the one shown lit; a dot on the achievements while a tier waits.
 *  `inBar`: in the wide top bar's row. */
function pageTabs(m: MetaSave, a: CodexArea, inBar: boolean, turned: () => void): Container {
  const c = new Container();
  // in the bar: midway between its medals and the crystals
  const from = a.bar ?? a.x + 450;
  c.position.set(inBar ? (from + a.x + a.w - PURSE) / 2 : a.x + a.w / 2, inBar ? 70 : a.y + 58);
  const tw = inBar ? barTabWidth(a) : Math.min(320, (a.w - 52 - 8 * CODEX_PAGES.length) / CODEX_PAGES.length);
  const th = 64;
  CODEX_PAGES.forEach((id, i) => {
    const on = codexPage() === id;
    const tab = new Container();
    tab.x = (i - (CODEX_PAGES.length - 1) / 2) * (tw + 8);
    tab.addChild(
      new Graphics()
        .roundRect(-tw / 2, -th / 2 + 6, tw, th, th / 2)
        .fill({ color: P.line, alpha: 0.35 })
        .roundRect(-tw / 2, -th / 2, tw, th, th / 2)
        .fill(on ? P.brass : LIGHT.face)
        .stroke({ width: 5, color: on ? P.line : LIGHT.edge }),
      fit(on ? label(t(`codex.page.${id}`), 32, { fill: P.cream, stroke: { color: P.line, width: 6 } }) : ink(t(`codex.page.${id}`), 32, { fill: P.inkSoft }), tw - 50),
    );
    if (id === 'feats' && achievementsClaimable(m)) redDot(tab, tw / 2 - 16, -th / 2 + 6);
    if (!on)
      tappable(tab, () => {
        setCodexPage(id);
        if (id === 'feats') scrollFeats();
        if (id === 'potions') scrollForms();
        turned();
      });
    c.addChild(tab);
  });
  return c;
}
