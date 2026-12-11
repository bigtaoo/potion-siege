// The player's own notes on friends ("my brother", "Anna from work"): kept on the platform's shelf
// (localStorage ps.social; Bridge's store on Playgama, rule 3.2.1), never sent to our server, so a
// friend's real name never reaches it. Keyed by the friend's tag; a removed friend's note goes with them.

import { NOTES_KEY } from '../core/keys';
import type { Platform } from '../platform/types';

export { NOTES_KEY };
/** The longest note kept. */
export const NOTE_MAX = 40;

type Shelf = Pick<Storage, 'getItem' | 'setItem'>;

const local = (): Shelf | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/** The platform's shelf: its own store where it has one (Playgama), else the page's localStorage. */
export const shelfOf = (p: Pick<Platform, 'shelf'>): Shelf | null => (p.shelf === undefined ? local() : p.shelf);

export class FriendNotes {
  private readonly notes: Record<string, string> = {};

  constructor(private readonly store: Shelf | null = local()) {
    try {
      const doc = JSON.parse(store?.getItem(NOTES_KEY) ?? '{}') as { notes?: unknown } | null;
      const notes = doc?.notes;
      if (notes && typeof notes === 'object') {
        for (const [tag, v] of Object.entries(notes)) if (typeof v === 'string' && /^[0-9A-F]{6}$/.test(tag)) this.notes[tag] = v.slice(0, NOTE_MAX);
      }
    } catch {
      // a broken shelf starts empty
    }
  }

  get(tag: string): string {
    return this.notes[tag] ?? '';
  }

  /** Keeps `text` (trimmed, at most NOTE_MAX) for `tag`; empty drops it. */
  set(tag: string, text: string): void {
    const note = text.trim().slice(0, NOTE_MAX);
    if (note) this.notes[tag] = note;
    else delete this.notes[tag];
    this.save();
  }

  /** Drops the notes of tags no longer friends. */
  keep(tags: readonly string[]): void {
    const live = new Set(tags);
    const gone = Object.keys(this.notes).filter((t) => !live.has(t));
    for (const t of gone) delete this.notes[t];
    if (gone.length) this.save();
  }

  private save(): void {
    try {
      this.store?.setItem(NOTES_KEY, JSON.stringify({ notes: this.notes }));
    } catch {
      // full or blocked storage: the note lasts this visit
    }
  }
}
