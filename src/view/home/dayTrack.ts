// The seven-day track the login and welcome panels share: four days on the first row; days five
// and six, then the big seventh, on the second. Claimed days ticked, today's lit up.

import { Container, Graphics, type Text } from 'pixi.js';
import { t } from '../../i18n';
import { ink, lightTile, P } from '../kit';
import { claimedTile, markClaimed } from './shared';
import { gem } from '../ui';

/** What a day's tile shows: its art in the middle and the line at its foot (what it gives). */
export interface TrackDay {
  art: Container;
  foot: Text;
}

/** The seven tiles, the first row's middle at `top`: `done` days claimed, the next one lit when
 *  it `can` be claimed today. `face` draws an unclaimed tile, `day` what day `i` gives. */
export function dayTrack(
  done: number,
  can: boolean,
  top: number,
  day: (i: number, last: boolean) => TrackDay,
  face: (w: number, h: number) => Container = (w, h) => lightTile(w, h, 24),
): Container {
  const track = new Container();
  for (let i = 0; i < 7; i++) {
    const last = i === 6;
    const w = last ? 400 : 190;
    const tile = new Container();
    tile.position.set(last ? 210 : -315 + (i % 4) * 210, i < 4 ? top : top + 260);
    const lit = can && i === done;
    const got = i < done;
    tile.addChild(got ? claimedTile(w, 220) : face(w, 220));
    if (lit) tile.addChild(new Graphics().roundRect(-w / 2 - 6, -116, w + 12, 232, 28).stroke({ width: 8, color: P.brass }));
    const name = ink(t('day', { n: i + 1 }), 34, { fill: lit ? P.brassDark : P.inkSoft });
    name.position.set(0, -76);
    const { art, foot } = day(i, last);
    tile.addChild(art, name, foot);
    if (got) markClaimed(tile, foot);
    track.addChild(tile);
  }
  return track;
}

/** A day that gives `n` crystals: the gem, bigger on the seventh, and the count. */
export function crystalDay(n: number, last: boolean): TrackDay {
  const foot = ink(String(n), 40);
  foot.position.set(0, 72);
  return { art: gem(new Graphics(), 0, -6, last ? 50 : 38), foot };
}
