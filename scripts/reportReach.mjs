// The 1.0.0 systems' reach for `npm run report`: of the players whose campaign got to stage 5 (a
// run_start of a campaign cause on stage 5 or later), how many ever used each new system, with
// the 95% range a share that small can mean (Wilson), and the same count over every player.
// At 10-30 players a build, read the counts, not the shares (docs/plan-2026-12b.md T04).

/** The run_start causes that play the campaign (src/game/runSession.ts RunCause). */
const CAMPAIGN = new Set(['first', 'again', 'next', 'autoplay']);

/** The goal of each goal stage, as src/sim/armyHooks.ts GOAL_STAGES has it (a test holds them
 *  equal): run_start and run_end carry the stage, so the report names the goal without the main
 *  chunk sending another field. */
export const GOAL_STAGES = { 15: 'hold', 19: 'escort', 25: 'beacon', 29: 'hold', 35: 'escort', 39: 'beacon', 45: 'hold', 49: 'escort' };
const GOAL_IDS = ['hold', 'escort', 'beacon'];
const goalOf = (p) => (CAMPAIGN.has(p.cause) ? GOAL_STAGES[Number(p.stage)] : undefined);

/** Each system and the events that say a player used it. */
export const SYSTEMS = [
  { id: 'pass', label: 'pass claimed', names: ['pass_claim'] },
  { id: 'events', label: 'live event', names: ['event_open', 'event_run'] },
  { id: 'runes', label: 'rune fitted', names: ['rune_op'], when: (p) => p.op === 'fit' },
  // the starter chest opens for everyone at the first gift, so it says nothing about the system
  { id: 'chests', label: 'chest opened', names: ['chest_open'], when: (p) => p.id !== 'starter' },
  { id: 'shop', label: 'shop opened', names: ['home_view'], when: (p) => p.tab === 'shop' },
  { id: 'bought', label: 'shop bought', names: ['iap'], when: (p) => p.outcome === 'granted' },
  { id: 'friends', label: 'friend added', names: ['friend_add'] },
  { id: 'duels', label: 'duel', names: ['duel_send', 'duel_answer'] },
  { id: 'share', label: 'shared', names: ['share'] },
  { id: 'goal', label: 'goal stage', names: ['run_start'], when: (p) => !!goalOf(p) },
];

/** The 95% Wilson range of k out of n, in whole percent: [low, high]; null with no players. */
export function wilson(k, n) {
  if (!n) return null;
  const z = 1.96;
  const p = k / n;
  const mid = p + (z * z) / (2 * n);
  const half = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  const div = 1 + (z * z) / n;
  return [Math.round((100 * (mid - half)) / div), Math.round((100 * (mid + half)) / div)];
}

/** The players who reached stage 5 and, per system, how many of them and of all used it. */
export function reachRows(events) {
  const all = new Set();
  const base = new Set();
  for (const e of events) {
    if (!e.uid) continue;
    all.add(e.uid);
    const p = e.props ?? {};
    if (e.name === 'run_start' && CAMPAIGN.has(p.cause) && Number(p.stage) >= 5) base.add(e.uid);
  }
  const rows = SYSTEMS.map((s) => {
    const used = new Set();
    let seen = false;
    for (const e of events) {
      if (!s.names.includes(e.name)) continue;
      seen = true;
      if (e.uid && (!s.when || s.when(e.props ?? {}))) used.add(e.uid);
    }
    const reached = [...used].filter((u) => base.has(u)).length;
    return { id: s.id, label: s.label, reached, all: used.size, range: wilson(reached, base.size), seen };
  });
  return { base: base.size, players: all.size, rows, goals: goalRows(events) };
}

/** Per goal: the players who started a stage of it and those who won one (the last report of a
 *  run wins: a revived run reports twice). */
export function goalRows(events) {
  const kind = new Map(); // `${uid}:${run}` -> the goal of a campaign run on a goal stage
  const started = Object.fromEntries(GOAL_IDS.map((g) => [g, new Set()]));
  const last = new Map();
  for (const e of events) {
    const p = e.props ?? {};
    const key = `${e.uid}:${p.run}`;
    if (e.name === 'run_start' && e.uid && goalOf(p)) {
      kind.set(key, goalOf(p));
      started[goalOf(p)].add(e.uid);
    } else if ((e.name === 'run_end' || e.name === 'run_quit') && kind.has(key)) last.set(key, p.result);
  }
  const won = Object.fromEntries(GOAL_IDS.map((g) => [g, new Set()]));
  for (const [key, result] of last) if (result === 'won') won[kind.get(key)].add(key.slice(0, key.lastIndexOf(':')));
  return GOAL_IDS.map((id) => ({ id, started: started[id].size, won: won[id].size }));
}

export function printReach({ base, players, rows, goals }, log = console.log) {
  log(`\n== System reach (players whose campaign reached stage 5: ${base} of ${players}) ==`);
  log(`${'system'.padEnd(14)}${'of them'.padStart(8)}${'share'.padStart(8)}   95% range${'all'.padStart(8)}`);
  for (const r of rows) {
    const share = base ? `${Math.round((100 * r.reached) / base)}%` : '-';
    const range = r.range ? `${r.range[0]}-${r.range[1]}%` : '-';
    const none = r.seen ? '' : '   (no such event in this file)';
    log(`${r.label.padEnd(14)}${String(r.reached).padStart(8)}${share.padStart(8)}   ${range.padEnd(9)}${String(r.all).padStart(8)}${none}`);
  }
  log(`  goal stages, players started / won: ${goals.map((g) => `${g.id} ${g.started}/${g.won}`).join(', ')}`);
  if (base < 30) {
    log(`  ${base} players: read the counts. 3+ players on a row is a lead, most of them a finding; two builds`);
    log('  differ only ~40 points apart at 20 each. Pool builds that left a system alone (skill data-check).');
  }
}
