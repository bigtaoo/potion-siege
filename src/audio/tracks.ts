// The music's names and rate, without the songs: the page needs only these, the recipes
// (music.ts, songs/) load in the render worker, or in a chunk of their own without one.

export type TrackId = 'workshop' | 'workshop2' | 'battle' | 'battle2' | 'boss' | 'victory' | 'defeat';
export const TRACK_IDS: readonly TrackId[] = ['workshop', 'workshop2', 'battle', 'battle2', 'boss', 'victory', 'defeat'];

/** Music is rendered at a modest rate: it is soft and mono, and it halves the work. */
export const MUSIC_RATE = 22050;
