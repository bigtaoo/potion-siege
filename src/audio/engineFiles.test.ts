// The engine with sound files (fileAudio.ts, a chunk loaded at game_ready), a sound
// with a file is never synthesized, an effect's file plays at its recipe's level, a loop plays
// between its pads, and a file that fails is synthesized, or silent where synthesis is off.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { FILE_PEAK, LOOP_PAD, synthOn } from './audioFiles';
import { answer, FakeContext, FakeGain, FakeSource, FakeWorker, lastOf, setupAudio } from './fakeAudio';
import type { RenderJob } from './render.worker';
import { SFX_IDS, SFX_META } from './sfxMeta';

vi.mock('./audioFiles', async (orig) => ({
  ...(await orig<typeof import('./audioFiles')>()),
  SFX_FILES: ['tap', 'win'],
  MUSIC_FILES: { workshop: 0.5, battle: 0.25 },
  synthOn: vi.fn((await orig<typeof import('./audioFiles')>()).synthOn),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  FakeContext.made = [];
  FakeWorker.made = [];
});

const flush = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await new Promise<void>((r) => setTimeout(r, 0));
};

/** A fetch that serves 8000 + url.length bytes (a second at the fake rate), failing what `fail` names. */
function serve(fail: (url: string) => boolean = () => false) {
  const asked: string[] = [];
  vi.stubGlobal('fetch', (url: string) => {
    asked.push(url);
    if (fail(url)) return Promise.resolve({ ok: false, status: 404 });
    return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8000 + url.length)) });
  });
  return asked;
}

const own = (asked: string[]): string[] => asked.filter((u) => !u.includes('rx_'));
const jobs = (): RenderJob[] => FakeWorker.made.flatMap((w) => w.posted as RenderJob[]);
const answerAll = (): void => {
  for (let i = 0; i < 10; i++) for (const w of FakeWorker.made) answer(w);
};

describe('the engine with sound files', () => {
  it('fetches nothing before game_ready, then the effects, the wanted loop and the one after it', async () => {
    const asked = serve();
    const { audio, tap } = setupAudio(undefined, undefined, false);
    audio.music('workshop');
    tap();
    await flush();
    expect(asked).toEqual([]);
    void audio.ready('web');
    await audio.ready('web');
    await flush();
    expect(own(asked)).toEqual(['/sfx/tap.mp3', '/sfx/win.mp3', '/music/workshop.mp3', '/music/battle.mp3']);
    expect(asked.some((u) => u.includes('rx_'))).toBe(true);
  });

  it('leaves the loops for the first tap when game_ready went out before it', async () => {
    const asked = serve();
    const { audio, tap, loaded } = setupAudio();
    audio.music('workshop');
    await loaded;
    await flush();
    expect(own(asked)).toEqual(['/sfx/tap.mp3', '/sfx/win.mp3']);
    tap();
    await flush();
    expect(own(asked)).toEqual(['/sfx/tap.mp3', '/sfx/win.mp3', '/music/workshop.mp3', '/music/battle.mp3']);
  });

  it('fetches the clips at the first tap when game_ready went out before it', async () => {
    const asked = serve();
    const { tap, loaded } = setupAudio();
    await loaded;
    await flush();
    expect(asked.some((u) => u.includes('rx_'))).toBe(false);
    tap();
    await flush();
    expect(asked.some((u) => u.includes('rx_'))).toBe(true);
  });

  it('never renders what has a file', async () => {
    serve();
    const { audio, tap, loaded } = setupAudio();
    await loaded;
    audio.music('workshop');
    tap();
    answerAll();
    const sfx = jobs().filter((j) => j.kind === 'sfx').map((j) => j.id);
    expect(sfx).toEqual(SFX_IDS.filter((id) => id !== 'tap' && id !== 'win'));
    expect(jobs().filter((j) => j.kind === 'music').map((j) => j.id)).toEqual(['battle2']);
    await flush();
    expect(audio.status().sfx).toBe(SFX_IDS.length);
  });

  it("plays an effect from its file at its recipe's level", async () => {
    serve();
    const { audio, tap, loaded } = setupAudio();
    await loaded;
    tap();
    const ctx = FakeContext.made[0];
    ctx.become('running');
    await flush();
    audio.play('tap');
    const src = lastOf(ctx.of('source') as FakeSource[])!;
    expect(src.buffer!.length).toBe(8000 + '/sfx/tap.mp3'.length);
    const gains = (ctx.of('gain') as FakeGain[]).map((g) => g.gain.value);
    expect(gains).toContainEqual(expect.closeTo((SFX_META.tap.gain * 0.9) / FILE_PEAK, 6));
  });

  it('loops a file between its pads, starting after the head pad', async () => {
    serve();
    const { audio, tap, loaded } = setupAudio();
    await loaded;
    audio.music('workshop');
    tap();
    const ctx = FakeContext.made[0];
    ctx.become('running');
    await flush();
    expect(audio.status().playing).toBe('workshop');
    const loop = (ctx.of('source') as FakeSource[]).find((s) => s.loop)!;
    expect([loop.loopStart, loop.loopEnd, loop.offset]).toEqual([LOOP_PAD, LOOP_PAD + 0.5, LOOP_PAD]);
  });

  it('a synthesized loop still plays whole', async () => {
    serve();
    const { audio, tap, loaded } = setupAudio();
    await loaded;
    audio.music('boss');
    tap();
    const ctx = FakeContext.made[0];
    ctx.become('running');
    answerAll();
    await flush();
    const loop = (ctx.of('source') as FakeSource[]).find((s) => s.loop)!;
    expect([loop.loopStart, loop.loopEnd, loop.offset]).toEqual([0, 0, 0]);
  });

  it('lets a loop from a file go once it is not near, and decodes it again from its bytes', async () => {
    const asked = serve();
    const { audio, tap, loaded } = setupAudio();
    await loaded;
    audio.music('workshop');
    tap();
    FakeContext.made[0].become('running');
    answerAll();
    await flush();
    expect(audio.status().tracks).toEqual(expect.arrayContaining(['workshop', 'battle']));
    audio.music('victory');
    answerAll();
    await flush();
    expect(audio.status().playing).toBe('victory');
    expect(audio.status().tracks).not.toContain('battle');
    audio.music('battle');
    await flush();
    expect(audio.status().tracks).toContain('battle');
    expect(asked.filter((u) => u.includes('/music/battle'))).toHaveLength(1);
  });

  it('synthesizes a sound whose file fails', async () => {
    serve((u) => u.includes('tap.mp3') || u.includes('workshop.mp3'));
    const { audio, tap, loaded } = setupAudio();
    await loaded;
    audio.music('workshop');
    tap();
    await flush();
    answerAll();
    await flush();
    answerAll();
    expect(jobs()).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'tap' }), expect.objectContaining({ id: 'workshop' })]));
    expect(jobs().some((j) => j.id === 'win')).toBe(false);
    expect(audio.status().sfx).toBe(SFX_IDS.length);
  });

  it('with synthesis off renders nothing, and a sound without its file stays silent', async () => {
    serve((u) => u.includes('win.mp3'));
    vi.mocked(synthOn).mockReturnValueOnce(false);
    const { audio, tap } = setupAudio(undefined, undefined, false);
    audio.useSynth(false);
    await audio.ready('playgama');
    tap();
    const ctx = FakeContext.made[0];
    ctx.become('running');
    await flush();
    answerAll();
    expect(jobs()).toEqual([]);
    expect(audio.status().sfx).toBe(1);
    const before = ctx.of('source').length;
    audio.play('win');
    audio.play('hitFire');
    expect(ctx.of('source')).toHaveLength(before);
    audio.play('tap');
    expect(ctx.of('source')).toHaveLength(before + 1);
  });

  it('renders nothing while the files are unknown where synthesis waits for them', async () => {
    serve();
    const { audio, tap } = setupAudio(undefined, undefined, false);
    audio.useSynth(false);
    audio.music('workshop');
    tap();
    answerAll();
    expect(jobs()).toEqual([]);
    await audio.ready('web');
    answerAll();
    expect(jobs().length).toBeGreaterThan(0);
  });
});
