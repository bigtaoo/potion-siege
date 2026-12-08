import './layout/measure';
import { Container, Text } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { bossCard } from './hudBossCard';

const words = (c: Container) => c.children.filter((o): o is Text => o instanceof Text).map((o) => o.text);

describe('bossCard', () => {
  it('names a chapter boss with its taunt, trait and weakness, and draws afresh each time', () => {
    const c = new Container();
    bossCard(c, 'clock', 'fire');
    expect(words(c)).toEqual([t('bossNew'), t('enemy.clock'), t('story.boss.clock'), t('codex.trait.clock'), t('bossWeak', { weak: 'fire' })]);
    bossCard(c, 'boss', 'ice');
    expect(words(c)).toEqual([t('bossNew'), t('enemy.boss'), t('story.boss.boss'), t('bossWeak', { weak: 'ice' })]);
  });
});
