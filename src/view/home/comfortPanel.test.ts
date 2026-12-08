// The play and access panel as the player meets it: opened from the settings over the real game,
// its switches tapped by their English captions and read back from the save, the keys listed;
// and auto-merge in the battle's pause once it is open.
import '../layout/measure';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Container } from 'pixi.js';
import { setLocale, t } from '../../i18n';
import { AUTO_MERGE_AFTER } from '../../game/autoMerge';
import { home } from '../../game/homeScreen';
import { KEY_LIST } from '../../game/keyList';
import { openPause } from '../../game/pause';
import { buttons, englishPage, play, tap, texts, veteran, world, type World } from '../../game/testWorld';
import { newMeta, type MetaSave } from '../../sim/meta';
import { COMFORT_SWITCHES, switchName } from '../soundSwitches';

beforeAll(englishPage);
afterEach(() => void setLocale('en'));

/** The panel opened the way a player opens it: the settings, then its row. */
function comfort(save: MetaSave = veteran()): World {
  const w = world(save);
  w.game.homeUi.tab = 'battle';
  home(w.game);
  tap(w.stage, t('sound.settings'));
  tap(w.stage, t('comfort.title'));
  expect(w.game.homeUi.panel).toBe('comfort');
  return w;
}

function row(w: World, caption: string): Container {
  const found = buttons(w.stage, caption);
  expect(found).toHaveLength(1);
  return found[0];
}

const reads = (w: World, caption: string) => texts(row(w, caption)).find((s) => s === t('sound.on') || s === t('sound.off'));

describe('the play and access panel', () => {
  it('opens from its row in the settings with its three switches', () => {
    const w = comfort();
    for (const which of COMFORT_SWITCHES) expect(texts(w.stage)).toContain(switchName(which));
  });

  it.each(COMFORT_SWITCHES)('flips %s in the save and stays open', (which) => {
    const w = comfort();
    const caption = switchName(which);
    expect(reads(w, caption)).toBe(t('sound.off'));
    tap(w.stage, caption);
    expect(w.save().sound[which]).toBe(true);
    expect(w.game.homeUi.panel).toBe('comfort');
    expect(reads(w, caption)).toBe(t('sound.on'));
  });

  it('says auto-merge opens after stage 5 until it does, and what it does once open', () => {
    const early = comfort(Object.assign(newMeta(), { runs: 4, tutorial: true, cleared: AUTO_MERGE_AFTER - 1, stage: AUTO_MERGE_AFTER }));
    expect(texts(early.stage)).toContain(t('unlockAt', { n: AUTO_MERGE_AFTER }));
    expect(texts(early.stage)).not.toContain(t('comfort.autoMergeHow'));
    const open = comfort();
    expect(texts(open.stage)).toContain(t('comfort.autoMergeHow'));
  });

  it('lists every key with what it does where there is a keyboard', () => {
    const w = comfort();
    const shown = texts(w.stage);
    expect(shown).toContain(t('comfort.keys'));
    for (const [, words] of KEY_LIST) expect(shown).toContain(t(words));
    expect(shown).toContain(t('comfort.key.space'));
    expect(shown).toContain('Esc');
  });

  it('closes with its close button', () => {
    const w = comfort();
    const close = w.stage.getChildByLabel('panel_close', true)!;
    close.emit('pointertap', { stopPropagation() {} } as never);
    expect(w.game.homeUi.panel).toBe(null);
  });
});

describe('auto-merge in the pause', () => {
  it('stands among the pause switches once open, and flips there', () => {
    const w = world();
    play(w);
    openPause(w.game);
    tap(w.stage, switchName('autoMerge'));
    expect(w.save().sound.autoMerge).toBe(true);
  });

  it('is not there before stage 5 is cleared', () => {
    const w = world(Object.assign(newMeta(), { runs: 4, tutorial: true, upgradeHint: true, cleared: 2, stage: 3 }));
    play(w);
    openPause(w.game);
    expect(texts(w.stage)).toContain(t('pause.title'));
    expect(texts(w.stage)).not.toContain(switchName('autoMerge'));
  });
});
