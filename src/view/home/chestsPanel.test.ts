// The chests panel (chestsPanel.ts): every chest's odds on show, the notes that explain them, the
// shards, and the day's ad for a silver chest.
import '../layout/measure';
import { Container, FederatedPointerEvent } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { texts } from '../../game/testWorld';
import { chestCards } from '../../sim/cardSave';
import { oddsNow } from '../../sim/chests';
import { claimAdChest, newMeta } from '../../sim/meta';
import { HERO_KINDS } from '../../sim/types';
import { PillButton } from '../kit';
import { chestsPanel, oddsText, PANEL_CHESTS } from './chestsPanel';
import { loggedActions, PHONE } from './homeTestBits';

const TODAY = '2026-12-08';
const tap = (b: Container) => b.emit('pointertap', { stopPropagation: () => {} } as unknown as FederatedPointerEvent);

function open(all = false) {
  const m = newMeta();
  if (all) m.unlocked = [...HERO_KINDS];
  return m;
}

describe('the odds as written', () => {
  it('keeps one place under ten and whole numbers above', () => {
    expect(oddsText(0.5)).toBe('0.5%');
    expect(oddsText(4.5)).toBe('4.5%');
    expect(oddsText(75)).toBe('75%');
    expect(oddsText(0)).toBe('0%');
  });
});

describe('the chests panel', () => {
  it('lists every chest with its cards and its four odds as they stand', () => {
    const m = open(true);
    m.cleared = 25;
    const panel = chestsPanel(m, loggedActions().act, TODAY, true, true, PHONE);
    for (const id of PANEL_CHESTS) {
      const row = panel.getChildByLabel(`odds_${id}`, true)!;
      const words = texts(row);
      expect(words).toContain(t(`cards.chest.${id}`));
      expect(words).toContain(t('cards.size', { n: id === 'pouch' ? chestCards('pouch', 26) : chestCards(id) }));
      for (const v of oddsNow(m, id)) expect(words).toContain(oddsText(v));
    }
  });

  it('says a locked rarity passes its share down, and counts the pity left', () => {
    const early = texts(chestsPanel(open(), loggedActions().act, TODAY, true, true, PHONE));
    expect(early).toContain(`· ${t('cards.passDown')}`);
    expect(early).toContain(`· ${t('cards.overflow')}`);
    const m = open(true);
    m.cards.sinceEpic = 4;
    const all = texts(chestsPanel(m, loggedActions().act, TODAY, true, true, PHONE));
    expect(all).not.toContain(`· ${t('cards.passDown')}`);
    expect(all.some((s) => s.includes(t('cards.pityEpic', { n: 6 })))).toBe(true);
  });

  it('shows the shards held', () => {
    const m = open();
    m.cards.shards = 37;
    expect(texts(chestsPanel(m, loggedActions().act, TODAY, true, true, PHONE))).toContain(t('cards.shards', { n: 37 }));
  });

  it("offers the day's silver chest for an ad, and tomorrow once taken", () => {
    const m = open();
    const { act, calls } = loggedActions();
    const row = chestsPanel(m, act, TODAY, true, true, PHONE).getChildByLabel('adChest', true)!;
    expect(texts(row)).toContain(t('cards.adChest'));
    const b = row.children.find((c) => c instanceof PillButton) as PillButton;
    expect(b['enabled']).toBe(true);
    tap(b);
    expect(calls.map((c) => c[0])).toContain('adChest');
    expect(claimAdChest(m, TODAY)).toBe(true);
    const after = chestsPanel(m, act, TODAY, true, true, PHONE).getChildByLabel('adChest', true)!;
    expect(texts(after)).toContain(t('tomorrow'));
  });

  it('keeps the ad button off with no ad to play, and leaves the row out on a host without ads', () => {
    const off = chestsPanel(open(), loggedActions().act, TODAY, false, true, PHONE).getChildByLabel('adChest', true)!;
    expect((off.children.find((c) => c instanceof PillButton) as PillButton)['enabled']).toBe(false);
    expect(chestsPanel(open(), loggedActions().act, TODAY, false, false, PHONE).getChildByLabel('adChest', true)).toBeNull();
  });
});
