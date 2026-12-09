// The friends panel's cards: a friend (name, the player's own note, tower and stars, last played,
// note / remove / block), and a duel (who, the waves, where it stands, Play while it is open).

import type { Duel, Friend } from './api';
import { daysLeft, duelRows, type Row } from './duelRows';
import { NOTE_MAX } from './notes';
import type { Part, Sheet } from './sheet';
import { nameOf, st } from './text';

export interface FriendActs {
  note(tag: string): string;
  setNote(tag: string, text: string): void;
  remove(f: Friend): void;
  block(f: Friend): void;
}

/** A friend's card. */
export function friendCard(sheet: Sheet, f: Friend, acts: FriendActs): HTMLElement {
  const card = sheet.el('div', 'ps-so-card');
  const note = acts.note(f.tag);
  const head = sheet.row('ps-so-row', sheet.el('span', 'ps-so-grow', note ? `${nameOf(f.name)} · ${note}` : nameOf(f.name)));
  if (f.fresh) head.append(sheet.el('span', 'ps-so-tag', st('fresh')));
  const facts = [f.endless > 0 ? st('tower', { n: f.endless }) : '', f.stars > 0 ? st('stars', { n: f.stars }) : '', f.day ? st('seen', { day: f.day }) : ''];
  const line = sheet.el('div', 'ps-so-soft', facts.filter(Boolean).join(' · '));
  const tools = sheet.row(
    'ps-so-row',
    sheet.button('✎', () => editNote(), ''),
    sheet.button(st('remove'), () => acts.remove(f)),
    sheet.button(st('block'), () => acts.block(f), 'ps-so-warn'),
  );
  card.append(head, line, tools);
  const editNote = (): void => {
    const input = sheet.input(st('note'), NOTE_MAX);
    input.value = note;
    const done = (): void => acts.setNote(f.tag, input.value);
    input.addEventListener('keydown', (e) => {
      if ((e as unknown as KeyboardEvent).key === 'Enter') done();
    });
    tools.replaceChildren(input, sheet.button('✓', done, 'ps-so-go'));
    input.focus?.();
  };
  return card;
}

/** A duel's cards: one per friend it went to, or one for a duel received. `version`: this game's
 *  replay version; `play`: starts the battle that answers it. */
export function duelCards(sheet: Sheet, d: Duel, version: number, now: number, play: (d: Duel) => void): HTMLElement[] {
  return duelRows(d, version).map((r) => duelCard(sheet, d, r, now, play));
}

function duelCard(sheet: Sheet, d: Duel, r: Row, now: number, play: (d: Duel) => void): HTMLElement {
  const card = sheet.el('div', 'ps-so-card');
  const who = st(d.mine ? 'to' : 'from', { name: nameOf(r.other.name) });
  const good = r.status === 'won' ? 'ps-so-good' : r.status === 'lost' || r.status === 'bad' ? 'ps-so-bad' : 'ps-so-soft';
  card.append(sheet.row('ps-so-row', sheet.el('span', 'ps-so-grow', who), sheet.el('span', good, st(r.status))));
  const waves: Part[] = [];
  const wave = (n: number | undefined): string => (n === undefined ? '–' : st('wave', { n }));
  if (d.mine || r.mine.state !== 'open') waves.push(`${wave(r.mine.wave)} : ${wave(r.other.wave)}`);
  else waves.push(st('wave', { n: r.other.wave ?? 0 }));
  if (r.mine.state === 'unverified' || r.other.state === 'unverified') waves.push(` · ${st('unverified')}`);
  card.append(sheet.row('ps-so-row ps-so-soft', ...waves));
  if (!d.mine && r.mine.state === 'open' && !r.blocked) {
    card.append(
      sheet.el('div', 'ps-so-soft', `${st('playNote')} ${st('daysLeft', { n: daysLeft(d, now) })}`),
      sheet.row('ps-so-row', sheet.button(st('play'), () => play(d), 'ps-so-go')),
    );
  }
  return card;
}
