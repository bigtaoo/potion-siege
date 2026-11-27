// Crawlers and preview bots, out of the collector rows before anything is counted.
//
// A page on an open catalogue is opened far more often by a crawler than by a player: over
// 2026-10-16..11-27 it was 93 of 129 ids. They all render in software, start a run (so `run_start`
// is not a sign anyone is playing) and leave without ever touching the screen, so one rule holds
// them: software GPU and not one `first_input` in the whole file. A real player on a software
// renderer taps, and is kept.

/** Ids whose rows the reports should leave out, and why, over already-parsed events. */
export function botUids(events) {
  const software = new Set();
  const tapped = new Set();
  for (const e of events) {
    if (e.uid === undefined) continue;
    if (e.name === 'session_start' && e.props?.gpu === 'software') software.add(e.uid);
    else if (e.name === 'first_input') tapped.add(e.uid);
  }
  return new Set([...software].filter((u) => !tapped.has(u)));
}

/** `events` without the rows of ids `botUids` holds, and the counts to print. */
export function dropBots(events) {
  const bots = botUids(events);
  const kept = bots.size ? events.filter((e) => e.uid === undefined || !bots.has(e.uid)) : events;
  return { events: kept, bots: bots.size, rows: events.length - kept.length };
}

/** The line the reports print about what was dropped, or null when nothing was. */
export function botLine({ bots, rows }, off) {
  if (off) return bots ? `(kept ${bots} crawler id(s): --bots)` : null;
  return bots ? `(left out ${bots} crawler id(s), ${rows} row(s): software GPU and never a first_input; --bots keeps them)` : null;
}
