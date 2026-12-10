import { describe, expect, it } from 'vitest';
import { goodEvent, lineupEvent, towerEvent } from '../../../server/test/eventFixtures';
import { Battle } from '../battle';
import { battleSetup } from '../battleSetup';
import { newMeta } from '../metaSchema';
import { BALANCE } from '../types';
import { capOf, eventSetup } from './eventSetup';
import { tableEvents } from './events';

const [rush, lineup, tower] = tableEvents([goodEvent(), lineupEvent(), towerEvent()]);

describe("an event's battle", () => {
  it('fields the lineup event its own four potions, all at its level, whatever the save holds', () => {
    const m = newMeta();
    m.heroes.fire = 30;
    const s = eventSetup(m, lineup);
    expect([...s.lineup].sort()).toEqual(['fire', 'stone', 'tide', 'umbra']);
    for (const k of s.lineup) expect(s.heroLevels[k]).toBe(12);
    expect(s.stage).toBe(20);
    expect(s.goal).toBeUndefined();
    expect(s.endless).toBeFalsy();
  });

  it("climbs the tower under its rules, as tough as endless times hpScale, with the save's own potions", () => {
    const m = newMeta();
    const s = eventSetup(m, tower);
    const same = eventSetup(m, tableEvents([towerEvent({ params: { rules: ['swift', 'ironWall'], hpScale: 1, floors: 20 } })])[0]);
    const gold = eventSetup(m, tableEvents([towerEvent({ params: { rules: ['goldRain'], hpScale: 1, floors: 20 } })])[0]);
    expect(s.endless).toBe(true);
    expect(s.enemyHp / same.enemyHp).toBeCloseTo(1.1, 6);
    expect(s.modifiers?.enemySpeed).toBeGreaterThan(1);
    expect(gold.enemyHp).toBeCloseTo(battleSetup(m, BALANCE.endless.stage).enemyHp * BALANCE.endless.hpScale, 6);
    expect(s.lineup).toEqual(m.lineup);
  });

  it('sends the rush a boss in each wave up to its cap', () => {
    const s = eventSetup(newMeta(), rush);
    expect(s.modifiers?.bossWaves).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(s.goal).toBeUndefined();
    const b = new Battle(7, s);
    let first: { boss: boolean } | undefined;
    for (let i = 0; i < 30 * 30 && !first; i++) {
      b.step();
      first = b.drain().find((e) => e.type === 'wave') as { boss: boolean } | undefined;
    }
    expect(first?.boss).toBe(true);
  });

  it('is won at the tower floors, else the event waves within the stage', () => {
    expect(capOf(rush)).toBe(8);
    expect(capOf(lineup)).toBe(10);
    expect(capOf(tower)).toBe(20);
    expect(capOf(tableEvents([goodEvent({ params: { stage: 25, waves: 10 } })])[0])).toBe(10);
  });
});
