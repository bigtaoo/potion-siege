// The one line on what an enemy does, on the codex's enemy page (enemyDetail.ts traitLine).
import { beforeAll, describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { englishPage } from '../../game/testWorld';
import { ENEMY_KINDS } from '../../sim/types';
import { traitLine } from './enemyDetail';

beforeAll(englishPage);

describe('traitLine', () => {
  it('gives every enemy kind its own line', () => {
    const lines = ENEMY_KINDS.map(traitLine);
    expect(lines.every((l) => l.trim().length > 10)).toBe(true);
    expect(new Set(lines).size).toBe(ENEMY_KINDS.length);
  });

  it("gives the first battle's three and the first boss the story's lines", () => {
    expect(['grunt', 'runner', 'brute', 'boss'].map((k) => traitLine(k as never))).toEqual(
      ['grunt', 'runner', 'brute', 'boss'].map((k) => t(`story.trait.${k}` as never)),
    );
    expect(traitLine('clock')).toBe(t('codex.trait.clock'));
  });
});
