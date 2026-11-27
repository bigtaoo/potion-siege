import { describe, expect, it } from 'vitest';
import { botLine, botUids, dropBots } from '../../scripts/botFilter.mjs';

const start = (uid: string, gpu: string) => ({ name: 'session_start', ts: 0, uid, props: { gpu } });
const tap = (uid: string) => ({ name: 'first_input', ts: 1, uid, props: {} });
const run = (uid: string) => ({ name: 'run_start', ts: 2, uid, props: {} });

describe('the report leaving crawlers out', () => {
  it('holds an id that renders in software and never taps', () => {
    expect([...botUids([start('bot', 'software'), run('bot')])]).toEqual(['bot']);
  });

  it('keeps a real player on a software renderer, and any id that taps at all', () => {
    const rows = [start('soft', 'software'), run('soft'), tap('soft'), start('gpu', 'other'), run('gpu')];
    expect(botUids(rows).size).toBe(0);
    expect(dropBots(rows).events).toHaveLength(rows.length);
  });

  it('keeps a later session of an id that tapped in an earlier one', () => {
    expect(botUids([start('a', 'software'), tap('a'), start('a', 'software'), run('a')]).size).toBe(0);
  });

  it('drops every row of a crawler and counts what went, rows with no id included', () => {
    const rows = [{ name: 'beacon', ts: 0 }, start('bot', 'software'), run('bot'), start('p', 'other'), tap('p')];
    const out = dropBots(rows);
    expect(out.bots).toBe(1);
    expect(out.rows).toBe(2);
    expect(out.events.map((e) => e.uid)).toEqual([undefined, 'p', 'p']);
  });

  it('says what it left out, what it kept with --bots, and nothing when there were none', () => {
    const some = dropBots([start('bot', 'software'), run('bot')]);
    expect(botLine(some, false)).toMatch(/left out 1 crawler id\(s\), 2 row\(s\)/);
    expect(botLine(some, true)).toBe('(kept 1 crawler id(s): --bots)');
    expect(botLine(dropBots([start('p', 'other')]), false)).toBeNull();
  });
});
