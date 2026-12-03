import { Assets, Container, Texture } from 'pixi.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fakeArt, fakeFields } from '../fakeArt';
import { FIELD_WAIT, FieldArt } from './field';

const FADE = 1.6;

function field() {
  const f = new FieldArt();
  const view = new Container();
  view.addChild(f.ground);
  f.build(view);
  const chapter = vi.spyOn(f.scenery, 'chapter');
  return { f, chapter };
}

/** Makes chapter field `key` come in only when the returned function is called. */
function slow(key: string): () => Promise<void> {
  let arrive!: (t: Texture) => void;
  const load = Assets.load.bind(Assets);
  vi.spyOn(Assets, 'load').mockImplementation(((url: string) =>
    url.includes(key) ? new Promise<Texture>((r) => (arrive = r)) : load(url)) as never);
  return async () => {
    arrive(new Texture({ source: Texture.WHITE.source }));
    for (let i = 0; i < 4; i++) await Promise.resolve();
  };
}

describe("the field's scenery keeping to the art under it", () => {
  beforeAll(async () => {
    await fakeArt();
    await fakeFields(['bg_field']);
  });
  afterEach(() => vi.restoreAllMocks());

  it('comes at once with art in hand, fading with a fading field', () => {
    const { f, chapter } = field();
    f.show('bg_field');
    expect(chapter).toHaveBeenLastCalledWith('bg_field', 0);
    f.show('bg_field', true);
    expect(chapter).toHaveBeenLastCalledWith('bg_field', FADE);
  });

  it('clears while a swapped-in field is on its way, and comes with it', async () => {
    const come = slow('bg_snow');
    const { f, chapter } = field();
    f.show('bg_snow');
    expect(chapter).toHaveBeenLastCalledWith('');
    await come();
    expect(chapter).toHaveBeenLastCalledWith('bg_snow', 0);
  });

  it('keeps the old chapter while a fading field is on its way, then fades with it', async () => {
    const come = slow('bg_rail');
    const { f, chapter } = field();
    f.show('bg_rail', true);
    expect(chapter).not.toHaveBeenCalled();
    await come();
    expect(chapter).toHaveBeenLastCalledWith('bg_rail', FADE);
  });

  it("fades in over the chapter's colour when the art is late or cannot be had", async () => {
    const come = slow('bg_foundry');
    const { f, chapter } = field();
    f.show('bg_foundry');
    f.update(FIELD_WAIT + 0.1);
    await come();
    expect(chapter).toHaveBeenLastCalledWith('bg_foundry', FADE);
    f.show('bg_nowhere');
    for (let i = 0; i < 4; i++) await Promise.resolve();
    expect(chapter).toHaveBeenLastCalledWith('bg_nowhere', FADE);
  });
});
