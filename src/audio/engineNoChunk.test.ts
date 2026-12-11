// The engine when the files' chunk cannot load (offline after the page came): every sound is
// synthesized, even where synthesis waited for the chunk.

import { afterEach, expect, it, vi } from 'vitest';
import { answer, FakeContext, FakeWorker, setupAudio } from './fakeAudio';

vi.mock('./fileAudio', () => {
  throw new Error('chunk not loaded');
});

afterEach(() => {
  vi.unstubAllGlobals();
  FakeContext.made = [];
  FakeWorker.made = [];
});

it('synthesizes every sound when the files chunk fails', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
  const { audio, tap } = setupAudio(undefined, undefined, false);
  audio.useSynth(false);
  tap();
  expect(FakeWorker.made.flatMap((w) => w.posted)).toEqual([]);
  await audio.ready('playgama');
  for (let i = 0; i < 40; i++) for (const w of FakeWorker.made) answer(w);
  expect(audio.status().sfx).toBeGreaterThan(0);
});
