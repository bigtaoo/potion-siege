// Turns one battle's events into telemetry: onboarding firsts, wave progress, skill picks and a
// run summary at the end (or when the player leaves mid-run).

import type { Battle } from '../sim/battle';
import type { SkillId } from '../sim/skills';
import type { BattleEvent } from '../sim/types';
import type { Analytics } from './analytics';

export class RunTracker {
  private merges = 0;
  private maxStar = 1;
  private revives = 0;
  private picks: SkillId[] = [];
  private ended = false;
  private hiddenSent = false;

  constructor(
    private readonly a: Analytics,
    private readonly battle: Battle,
    /** 1-based run number for this player, across sessions. */
    private readonly run: number,
    cause: 'first' | 'again' | 'next' | 'autoplay' | 'challenge' | 'endless' | 'duel' | 'event',
  ) {
    const { lineup, heroLevels } = battle.setup;
    a.track('run_start', { run, cause, stage: battle.setup.stage, seed: battle.seed, lineup: [...lineup], levels: lineup.map((k) => heroLevels[k]) });
    a.replays?.start(run, battle);
  }

  onEvents(events: BattleEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'summon':
          this.a.first('first_summon', { t: this.a.sessionSeconds });
          break;
        case 'merge':
          this.merges++;
          this.maxStar = Math.max(this.maxStar, ev.star);
          this.a.first('first_merge', { t: this.a.sessionSeconds, wave: this.battle.wave });
          if (ev.star >= 3) this.a.first(`first_star${ev.star}`, { t: this.a.sessionSeconds, run: this.run });
          break;
        case 'wave':
          // one per wave per run: the "where do runs die" curve
          this.a.track('wave_start', { run: this.run, wave: ev.wave, boss: ev.boss, wall: this.wallPct() });
          break;
        case 'flask':
          // each spell as it lands: dragged, tapped or cast by itself, and how many it caught,
          // so the numbers show whether players aim at all
          this.a.track('cast', { run: this.run, wave: this.battle.wave, skill: ev.skill, how: ev.how, hits: ev.hits.length });
          break;
        case 'offer':
          // the boss offer and the tower's catalysts are no first-time choice of the player's,
          // and the collector has no first_boss
          if (ev.reason === 'upgrade' || ev.reason === 'ultimate') this.a.first(`first_${ev.reason}`, { t: this.a.sessionSeconds, wave: this.battle.wave });
          break;
        default:
          // the other events are the view's and the sound's, not the funnel's
          break;
      }
    }
  }

  onSkillPick(id: SkillId, offered: SkillId[]): void {
    this.picks.push(id);
    this.a.track('skill_pick', { run: this.run, id, offered, reason: this.battle.choiceReason, upgrades: this.battle.upgrades, wave: this.battle.wave });
  }

  onReviveOffer(): void {
    this.a.track('ad_offer', { placement: 'revive', run: this.run, wave: this.battle.wave });
  }

  onReviveResult(ok: boolean): void {
    if (ok) this.revives++;
    this.a.track('ad_result', { placement: 'revive', ok, run: this.run, wave: this.battle.wave });
  }

  onRerollOffer(): void {
    this.a.track('ad_offer', { placement: 'reroll', run: this.run, wave: this.battle.wave });
  }

  onRerollResult(ok: boolean): void {
    this.a.track('ad_result', { placement: 'reroll', ok, run: this.run, wave: this.battle.wave });
  }

  onDoubleOffer(): void {
    this.a.track('ad_offer', { placement: 'double', run: this.run, wave: this.battle.wave });
  }

  onDoubleResult(ok: boolean): void {
    this.a.track('ad_result', { placement: 'double', ok, run: this.run, wave: this.battle.wave });
  }

  /** Called on every result screen; a revived run reports again when it ends for good. */
  onEnd(): void {
    this.a.track('run_end', this.summary());
    if (this.battle.result === 'won') this.a.first('first_win', { run: this.run });
    this.a.replays?.end(this.run, this.battle);
  }

  /** Called when a fresh run replaces this one, the player gives up, or the page goes away mid-run. */
  close(reason: 'again' | 'pagehide' | 'giveup'): void {
    if (this.ended) return;
    this.ended = true;
    // given up on the pause panel, or the page left with the battle still on
    if (reason !== 'again' && !this.battle.result) this.a.track('run_quit', { ...this.summary(), giveUp: reason === 'giveup' });
    // a hidden page sends its replay itself (ReplayUpload.listen)
    if (reason !== 'pagehide') this.a.replays?.end(this.run, this.battle);
  }

  /** The page was hidden with the battle still on: a tab switch, or the first sign of a close
   *  (mobile browsers often skip pagehide). `run_hidden` once per run, its result `hidden` rather
   *  than `quit`: the player may come back. */
  hidden(): void {
    if (this.hiddenSent || this.ended || this.battle.result) return;
    this.hiddenSent = true;
    this.a.track('run_hidden', { ...this.summary(), result: 'hidden' });
  }

  /** The page came back from the back/forward cache with the battle still on: it can quit again. */
  reopen(): void {
    this.ended = false;
  }

  private wallPct(): number {
    return Math.round((100 * Math.max(0, this.battle.wall)) / this.battle.wallMax);
  }

  private summary() {
    const b = this.battle;
    return {
      run: this.run,
      result: b.result ?? 'quit',
      wave: b.wave,
      secs: Math.round(b.seconds),
      kills: b.kills,
      upgrades: b.upgrades,
      summons: b.summons,
      commander: b.commanderLevel,
      merges: this.merges,
      maxStar: this.maxStar,
      revives: this.revives,
      wall: this.wallPct(),
      skills: this.picks,
    };
  }
}
