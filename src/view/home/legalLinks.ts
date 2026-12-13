// The terms of service and the imprint (public/terms.html, public/imprint.html) under the privacy policy in the
// settings: two underlined words where the host allows a link out, their addresses as text where it allows none.

import { Container, Graphics, type Text } from 'pixi.js';
import { t } from '../../i18n';
import { fit as fitText, ink, P, tappable } from '../kit';
import type { HomeActions, LegalPage } from './types';

const PAGES: readonly LegalPage[] = ['terms', 'imprint'];

/** A page's address: the privacy policy's (sound.policyPage), its last part swapped. */
export const legalUrl = (page: LegalPage): string => t('sound.policyPage').replace(/privacy$/, page);

/** The two pages as underlined words side by side, each opening its page. */
export function legalLinks(act: HomeActions): Container {
  const row = new Container();
  const words = PAGES.map((page) => {
    const link = tappable(new Container(), () => act.legalPage?.(page));
    const word = ink(t(`legal.${page}`), 32, { fill: P.brassDark });
    word.anchor.set(0, 0.5);
    link.addChild(word, new Graphics().rect(0, 20, word.width, 3).fill(P.brassDark));
    return link;
  });
  const gap = 60;
  let x = -(words.reduce((w, l) => w + l.width, 0) + gap) / 2;
  for (const link of words) {
    link.x = x;
    x += link.width + gap;
    row.addChild(link);
  }
  return row;
}

/** The two pages' addresses as plain text, one a line, where the host allows no link out. */
export function legalAddress(width: number): Text {
  const bare = (page: LegalPage) => `${t(`legal.${page}`)}: ${legalUrl(page).replace(/^https?:\/\//, '')}`;
  const note = ink(PAGES.map(bare).join('\n'), 30, { fill: P.brassDark, align: 'center' });
  note.anchor.set(0.5);
  fitText(note, width);
  return note;
}
