// `npm run report -- <file> --buckets`: new players by the remote config they started on
// (server/remoteKeys.mjs). Each new player is placed by their first session_start: its `cfg`
// (the table id, `id:arm` with a bucket arm, `-` for the built-in numbers) and its `bucket` (0-9,
// fixed on the first launch, so a player who answers the privacy question later is in their arm
// from that launch on; `-` only for events from before buckets were kept). Rows per cfg x bucket
// and a total per cfg, so an arm can be read beside the rest of the same table:
//
//   new        players whose first session_start is in the file
//   conv       first sessions with >= 60 s of battle (the conversion proxy, as buildCompare.mjs)
//   play       mean minutes on screen per new player, all their sessions
//   run 2      started a second run
//   win        reached first_win
//   D1         came back on day 1, of the players installed at least a day before the newest event
//
// Low counts read as a direction at most (the data-check rules): a row under ~10 players is noise.

import { battleSecs, CONVERT_SECS, runsOf, sessionSecs, sessionSpans } from './playtestMetrics.mjs';

const DAY = 86_400_000;
const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : '-');

/** The new players' first config and bucket: uid -> { cfg, bucket, installTs, sid }. */
function newPlayers(events) {
  const players = new Map();
  for (const e of events) {
    if (e.name !== 'session_start' || e.session !== 1 || !e.uid || players.has(e.uid)) continue;
    players.set(e.uid, {
      cfg: typeof e.cfg === 'string' && e.cfg ? e.cfg : '-',
      bucket: Number.isInteger(e.bucket) ? String(e.bucket) : '-',
      installTs: e.ts,
      sid: e.sid,
    });
  }
  return players;
}

/** One row per cfg x bucket with players, then a total row (bucket 'all') per cfg. */
export function bucketRows(events) {
  const players = newPlayers(events);
  const newest = events.reduce((m, e) => Math.max(m, e.ts ?? 0), 0);
  const spans = [...sessionSpans(events).values()];
  const runs = [...runsOf(events).values()];
  const won = new Set(events.filter((e) => e.name === 'first_win').map((e) => e.uid));
  const back = new Set(events.filter((e) => e.name === 'session_start' && e.day === 1).map((e) => e.uid));

  const row = (cfg, bucket, uids) => {
    const mine = new Set(uids);
    const firstSids = new Set(uids.map((u) => players.get(u).sid));
    const battle = new Map();
    for (const r of runs) if (firstSids.has(r.sid)) battle.set(r.uid, (battle.get(r.uid) ?? 0) + battleSecs(r));
    const old = uids.filter((u) => newest - players.get(u).installTs >= DAY);
    return {
      cfg,
      bucket,
      players: uids.length,
      converted: [...battle.values()].filter((s) => s >= CONVERT_SECS).length,
      playMinutes: spans.filter((s) => mine.has(s.uid)).reduce((n, s) => n + sessionSecs(s), 0) / uids.length / 60,
      run2: new Set(runs.filter((r) => mine.has(r.uid) && r.run >= 2).map((r) => r.uid)).size,
      won: uids.filter((u) => won.has(u)).length,
      d1Base: old.length,
      d1: old.filter((u) => back.has(u)).length,
    };
  };

  const byCfg = new Map(); // cfg -> bucket -> uids
  for (const [uid, p] of players) {
    const buckets = byCfg.get(p.cfg) ?? new Map();
    buckets.set(p.bucket, [...(buckets.get(p.bucket) ?? []), uid]);
    byCfg.set(p.cfg, buckets);
  }
  const order = (a, b) => (a === '-' ? 1 : b === '-' ? -1 : a.localeCompare(b, 'en', { numeric: true }));
  const rows = [];
  for (const cfg of [...byCfg.keys()].sort(order)) {
    const buckets = byCfg.get(cfg);
    for (const bucket of [...buckets.keys()].sort(order)) rows.push(row(cfg, bucket, buckets.get(bucket)));
    rows.push(row(cfg, 'all', [...buckets.values()].flat()));
  }
  return rows;
}

export function printBuckets(rows, log = console.log) {
  log('\n== new players by remote config and bucket (first session) ==');
  if (!rows.length) return log('no new players in the file');
  const head = ['new', 5, 'conv', 7, 'play', 8, 'run 2', 7, 'win', 6, 'D1', 10];
  let line = `${'cfg'.padEnd(22)}${'bucket'.padEnd(8)}`;
  for (let i = 0; i < head.length; i += 2) line += String(head[i]).padStart(Number(head[i + 1]));
  log(line);
  for (const r of rows) {
    const d1 = r.d1Base ? `${pct(r.d1, r.d1Base)} /${r.d1Base}` : '-';
    log(
      `${r.cfg.slice(0, 21).padEnd(22)}${r.bucket.padEnd(8)}${String(r.players).padStart(5)}${pct(r.converted, r.players).padStart(7)}` +
        `${`${r.playMinutes.toFixed(1)}m`.padStart(8)}${pct(r.run2, r.players).padStart(7)}${pct(r.won, r.players).padStart(6)}${d1.padStart(10)}`,
    );
  }
}
