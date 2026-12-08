import { describe, expect, it } from 'vitest';
import { SafeStore } from '../platform/types';
import { BUCKETS, bucketOf } from '../../server/remoteKeys.mjs';
import { Battle } from '../sim/battle';
import { Analytics, type Clock } from './analytics';
import { RunTracker } from './runTracker';
import { MemorySink } from './sinks';

const DAY = 86_400_000;

function clockAt(ms: { now: number }): Clock {
  return { now: () => ms.now, offsetMinutes: () => 0 };
}

describe('Analytics', () => {
  it('keeps the player id and counts days and sessions across loads', () => {
    const store = new SafeStore(null);
    const time = { now: 10 * DAY + 3_600_000 };
    const sink = new MemorySink();
    const first = new Analytics(store, [sink], '1', 'web', clockAt(time));
    first.track('session_start');
    expect(first.day).toBe(0);
    expect(first.sessions).toBe(1);

    time.now += DAY;
    const second = new Analytics(store, [sink], '1', 'web', clockAt(time));
    second.track('session_start');
    expect(sink.events[1]).toMatchObject({ day: 1, session: 2, uid: sink.events[0].uid });
    expect(second.sessionId).not.toBe(first.sessionId);
  });

  it('reports a first-time milestone once per player', () => {
    const store = new SafeStore(null);
    const sink = new MemorySink();
    const a = new Analytics(store, [sink], '1', 'web');
    a.first('first_merge');
    a.first('first_merge');
    new Analytics(store, [sink], '1', 'web').first('first_merge');
    expect(sink.events.filter((e) => e.name === 'first_merge')).toHaveLength(1);
  });

  it('survives a broken sink and corrupt storage', () => {
    const store = new SafeStore(null);
    store.setItem('mb.player', '{not json');
    const a = new Analytics(store, [{ send: () => { throw new Error('boom'); } }], '1', 'web');
    expect(() => a.track('x')).not.toThrow();
  });

  it("gives a host's own sink the events before the player answers, and only once", () => {
    const collector = new MemorySink();
    const host = Object.assign(new MemorySink(), { beforeConsent: true });
    const a = new Analytics(new SafeStore(null), [collector, host], '1', 'web', undefined, undefined, 'hold');
    a.track('run_start');
    expect([collector.events.length, host.events.length]).toEqual([0, 1]);
    a.setSharing('send');
    a.track('run_end');
    expect(collector.events.map((e) => e.name)).toEqual(['run_start', 'run_end']);
    expect(host.events.map((e) => e.name)).toEqual(['run_start', 'run_end']);
    a.setSharing('off');
    a.track('run_quit');
    expect(host.events).toHaveLength(2);
  });
});

describe('RunTracker', () => {
  it('puts the remote config bucket and cfg on events, and the bucket on held ones once an id exists', () => {
    const sink = new MemorySink();
    const a = new Analytics(new SafeStore(null), [sink], '1', 'web', undefined, undefined, 'hold');
    a.cfg = 'ramp5';
    a.track('run_start');
    a.setSharing('send');
    a.cfg = '';
    a.track('run_end');
    const bucket = a.bucket;
    expect(sink.events[0]).toMatchObject({ name: 'run_start', bucket, cfg: 'ramp5' });
    expect(sink.events[1]).toMatchObject({ name: 'run_end', bucket });
    expect(sink.events[1]).not.toHaveProperty('cfg');
  });

  it("fixes the player's bucket on the first launch, before any id, and keeps it once the id comes", () => {
    const store = new SafeStore(null);
    const sink = new MemorySink();
    const a = new Analytics(store, [sink], '1', 'web', undefined, undefined, 'hold');
    const bucket = a.bucket;
    expect(a.playerId).toBeNull();
    expect(Number.isInteger(bucket) && bucket >= 0 && bucket < BUCKETS).toBe(true);
    a.track('session_start');
    a.setSharing('send');
    expect(sink.events[0].bucket).toBe(bucket);
    expect(new Analytics(store, [], '1', 'web').bucket).toBe(bucket);
  });

  it("gives a record from before buckets were kept its id's bucket, and a consenting new player theirs", () => {
    const store = new SafeStore(null);
    store.setItem('mb.player', JSON.stringify({ id: 'old-player', firstDay: 1, sessions: 3, firsts: [], src: 'direct', bucket: 99 }));
    expect(new Analytics(store, [], '1', 'web').bucket).toBe(bucketOf('old-player'));
    const fresh = new Analytics(new SafeStore(null), [], '1', 'web');
    expect(fresh.bucket).toBe(bucketOf(fresh.playerId ?? ''));
  });

  it('summarises a run and reports a quit only when the run is unfinished', () => {
    const sink = new MemorySink();
    const a = new Analytics(new SafeStore(null), [sink], '1', 'web');
    const b = new Battle(7);
    const run = new RunTracker(a, b, 1, 'first');
    b.summon();
    run.onEvents(b.drain());
    run.close('pagehide');
    run.close('pagehide');
    const names = sink.events.map((e) => e.name);
    expect(names).toEqual(['run_start', 'wave_start', 'first_summon', 'run_quit']);
    expect(sink.events[3].props).toMatchObject({ run: 1, result: 'quit', summons: 1 });
  });
});
